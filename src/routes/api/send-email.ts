import { createFileRoute } from "@tanstack/react-router";

/**
 * POST /api/send-email
 *
 * Server-side only — the RESEND_API_KEY never reaches the browser.
 * Requires an authenticated admin or active staff Bearer token.
 *
 * Body (JSON):
 * {
 *   to:      string | string[]   — recipient email(s)
 *   toName?: string              — display name
 *   subject: string
 *   html:    string              — HTML body
 *   text?:   string              — plain-text fallback
 *   replyTo?: string             — reply-to address
 *   tags?:   { name: string; value: string }[]
 * }
 */

interface SendEmailBody {
  to: string | string[];
  toName?: string;
  subject: string;
  html: string;
  text?: string;
  replyTo?: string;
  tags?: { name: string; value: string }[];
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RATE_WINDOW_MS = 60_000;
const RATE_MAX = 20;
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(userId: string): boolean {
  const now = Date.now();
  const bucket = rateBuckets.get(userId);
  if (!bucket || now > bucket.resetAt) {
    rateBuckets.set(userId, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (bucket.count >= RATE_MAX) return false;
  bucket.count += 1;
  return true;
}

async function authorizeSender(request: Request): Promise<{ ok: true; userId: string } | { ok: false; status: number; error: string }> {
  const authHeader = request.headers.get("authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return { ok: false, status: 401, error: "Authentication required" };
  }
  const token = authHeader.slice(7).trim();
  if (!token || token.split(".").length !== 3) {
    return { ok: false, status: 401, error: "Invalid authentication token" };
  }

  const { getSupabaseServerConfigIssue } = await import("@/integrations/supabase/server-env");
  const configIssue = getSupabaseServerConfigIssue();
  if (configIssue) {
    return { ok: false, status: 503, error: configIssue };
  }

  try {
    const { supabaseAdmin: typedAdminClient } = await import("@/integrations/supabase/legacy-client.server");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const supabaseAdmin = typedAdminClient as any;

    const { data: userRes, error: userErr } = await supabaseAdmin.auth.getUser(token);
    const user = userRes?.user;
    if (userErr || !user?.id) {
      return { ok: false, status: 401, error: "Invalid or expired session" };
    }

    const { data: roleRow } = await supabaseAdmin
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .eq("role", "admin")
      .maybeSingle();

    if (roleRow?.role === "admin") {
      return { ok: true, userId: user.id };
    }

    return { ok: false, status: 403, error: "Forbidden: Administrator access required" };
  } catch (err) {
    console.error("[send-email] auth verification failed", err);
    return { ok: false, status: 401, error: "Unable to verify session" };
  }
}

export const Route = createFileRoute("/api/send-email")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          // ── Authenticate & authorize caller ────────────────────────────
          const auth = await authorizeSender(request);
          if (!auth.ok) {
            return Response.json({ ok: false, error: auth.error }, { status: auth.status });
          }

          if (!checkRateLimit(auth.userId)) {
            return Response.json(
              { ok: false, error: "Rate limit exceeded. Please wait a minute before sending more emails." },
              { status: 429 },
            );
          }

          // ── Parse body ──────────────────────────────────────────────────
          const raw = await request.text();
          if (raw.length > 100_000) {
            return Response.json({ ok: false, error: "Payload too large" }, { status: 413 });
          }

          let body: SendEmailBody;
          try {
            body = JSON.parse(raw) as SendEmailBody;
          } catch {
            return Response.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
          }

          const { to, toName, subject, html, text, replyTo, tags } = body;

          if (!to || !subject || !html) {
            return Response.json(
              { ok: false, error: "Missing required fields: to, subject, html" },
              { status: 400 },
            );
          }

          const recipients = (Array.isArray(to) ? to : [to]).map((r) => String(r).trim()).filter(Boolean);
          if (recipients.length === 0 || recipients.length > 10) {
            return Response.json(
              { ok: false, error: "Provide between 1 and 10 recipient email addresses" },
              { status: 400 },
            );
          }
          if (!recipients.every((r) => EMAIL_RE.test(r))) {
            return Response.json({ ok: false, error: "Invalid recipient email address" }, { status: 400 });
          }
          if (replyTo && !EMAIL_RE.test(replyTo.trim())) {
            return Response.json({ ok: false, error: "Invalid replyTo email address" }, { status: 400 });
          }
          if (typeof subject !== "string" || subject.trim().length === 0 || subject.length > 200) {
            return Response.json({ ok: false, error: "Invalid subject" }, { status: 400 });
          }
          if (typeof html !== "string" || html.trim().length === 0) {
            return Response.json({ ok: false, error: "Invalid HTML body" }, { status: 400 });
          }

          // ── Resolve API key ──────────────────────────────────────────────
          const apiKey = process.env["RESEND_API_KEY"] ?? "";
          if (!apiKey) {
            console.warn("[send-email] RESEND_API_KEY not set — email skipped");
            return Response.json(
              { ok: false, error: "Email service not configured (RESEND_API_KEY missing)" },
              { status: 503 },
            );
          }

          // ── Build from address ───────────────────────────────────────────
          const from =
            process.env["EMAIL_FROM"] ?? "AYMO DIGITAL <no-reply@aymo.digital>";

          // ── Build recipients ─────────────────────────────────────────────
          const safeToName = toName ? toName.replace(/[<>\r\n]/g, "").trim().slice(0, 100) : "";
          const toField = safeToName && recipients.length === 1
            ? [`${safeToName} <${recipients[0]}>`]
            : recipients;

          // ── Call Resend API ──────────────────────────────────────────────
          const payload: Record<string, unknown> = {
            from,
            to: toField,
            subject: subject.trim(),
            html,
            ...(text ? { text } : {}),
            ...(replyTo ? { reply_to: replyTo.trim() } : {}),
            ...(Array.isArray(tags) ? { tags: tags.slice(0, 10) } : {}),
          };

          const resp = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${apiKey}`,
            },
            body: JSON.stringify(payload),
          });

          const data = (await resp.json()) as { id?: string; message?: string };

          if (!resp.ok) {
            console.error("[send-email] Resend error", resp.status, data);
            return Response.json(
              { ok: false, error: data?.message ?? `Resend returned ${resp.status}` },
              { status: 502 },
            );
          }

          return Response.json({ ok: true, id: data.id ?? "sent" });
        } catch (err) {
          console.error("[send-email] Unhandled error", err);
          return Response.json({ ok: false, error: "Internal server error" }, { status: 500 });
        }
      },
    },
  },
});
