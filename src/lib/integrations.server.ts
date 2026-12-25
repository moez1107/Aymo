import { decryptSecret, encryptSecret } from "./backup-crypto.server.ts";
import { getSecuritySecret } from "./admin-security-crypto.server.ts";
import { INTEGRATION_FIELD_CATALOG, type IntegrationFieldDef } from "./integrations-catalog.ts";
import { classifyDbError } from "./db-errors.ts";
import {
  getSupabaseServerConfigIssue,
  isSupabaseServerReady,
} from "../integrations/supabase/server-env.ts";

const ALLOWED_KEYS = new Set<string>(INTEGRATION_FIELD_CATALOG.map((f) => f.key));

export function normalizeWhatsAppNumber(raw: string, defaultCountryCode = "92"): string {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("00")) return digits.slice(2);
  if (digits.startsWith("0")) {
    const cc = defaultCountryCode.replace(/\D/g, "") || "92";
    return `${cc}${digits.slice(1)}`;
  }
  return digits;
}

export function maskSecretHint(value: string, isSecret: boolean): string {
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (!isSecret) return trimmed.slice(0, 64);
  if (trimmed.length <= 6) return "••••••";
  return `••••••${trimmed.slice(-4)}`;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function getDb(): Promise<any | null> {
  if (!isSupabaseServerReady() || getSupabaseServerConfigIssue()) {
    return null;
  }
  const { supabaseAdmin } = await import("@/integrations/supabase/legacy-client.server");
  return supabaseAdmin;
}

export async function getIntegrationValue(key: IntegrationFieldDef["key"]): Promise<string> {
  const db = await getDb();
  if (db) {
    try {
      const { data, error } = await db
        .from("integration_credentials")
        .select("secret_enc, enabled")
        .eq("key", key)
        .maybeSingle();
      if (!error && data?.enabled && data.secret_enc) {
        const decrypted = decryptSecret(String(data.secret_enc), getSecuritySecret()).toString("utf8").trim();
        if (decrypted) return decrypted;
      }
    } catch {
      // Fallback safely to process.env if DB row missing or encryption key changed
    }
  }
  return process.env[key]?.trim() || "";
}

export async function saveIntegrationValue(params: {
  key: IntegrationFieldDef["key"];
  value: string;
  userId: string;
}): Promise<{ ok: true; maskedHint: string } | { ok: false; error: string }> {
  if (!ALLOWED_KEYS.has(params.key)) {
    return { ok: false, error: "Unsupported integration key." };
  }
  const def = INTEGRATION_FIELD_CATALOG.find((f) => f.key === params.key)!;
  const clean = params.value.trim();
  if (!clean) {
    return { ok: false, error: `Enter a value for ${def.label}.` };
  }
  const db = await getDb();
  if (!db) {
    return { ok: false, error: "Supabase service credentials are not configured." };
  }
  const secretEnc = encryptSecret(clean, getSecuritySecret());
  const maskedHint = maskSecretHint(clean, def.isSecret);
  const { error } = await db.from("integration_credentials").upsert({
    key: params.key,
    category: def.category,
    label: def.label,
    secret_enc: secretEnc,
    masked_hint: maskedHint,
    is_secret: def.isSecret,
    enabled: true,
    updated_by: params.userId,
    updated_at: new Date().toISOString(),
  });
  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true, maskedHint };
}

export async function deleteIntegrationValue(key: IntegrationFieldDef["key"]): Promise<{ ok: boolean; error?: string }> {
  const db = await getDb();
  if (!db) return { ok: false, error: "Database not configured." };
  const { error } = await db.from("integration_credentials").delete().eq("key", key);
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function getIntegrationsStatusList() {
  const db = await getDb();
  let dbReady = true;
  let dbError: string | null = null;
  const dbMap = new Map<string, { masked_hint: string; updated_at: string; enabled: boolean }>();

  if (!db) {
    dbReady = false;
    dbError = getSupabaseServerConfigIssue() || "SUPABASE_URL / SUPABASE_SECRET_KEY not configured";
  } else {
    const { data, error } = await db
      .from("integration_credentials")
      .select("key, masked_hint, updated_at, enabled");
    if (error) {
      dbReady = false;
      dbError = error.message;
    } else if (Array.isArray(data)) {
      for (const row of data) {
        dbMap.set(String(row.key), {
          masked_hint: String(row.masked_hint || ""),
          updated_at: String(row.updated_at || ""),
          enabled: Boolean(row.enabled),
        });
      }
    }
  }

  const items = INTEGRATION_FIELD_CATALOG.map((def) => {
    const dbRow = dbMap.get(def.key);
    const envVal = process.env[def.key]?.trim() || "";
    const source: "db" | "env" | "none" = dbRow?.enabled
      ? "db"
      : envVal
        ? "env"
        : "none";
    return {
      ...def,
      configured: source !== "none",
      source,
      maskedHint: dbRow?.enabled
        ? dbRow.masked_hint
        : envVal
          ? maskSecretHint(envVal, def.isSecret)
          : "",
      updatedAt: dbRow?.updated_at || null,
    };
  });

  const dbIssue = dbReady ? "none" : classifyDbError(dbError);
  return { dbReady, dbIssue, dbError, items };
}

async function logAutomation(params: {
  clientId?: string | null | undefined;
  eventType: string;
  channel: "email" | "whatsapp";
  recipient: string;
  status: "sent" | "failed" | "skipped";
  subject?: string | undefined;
  errorMessage?: string | undefined;
  providerMessageId?: string | undefined;
}) {
  try {
    const db = await getDb();
    if (!db) return;
    await db.from("automation_logs").insert({
      client_id: params.clientId ?? null,
      event_type: params.eventType,
      channel: params.channel,
      recipient: params.recipient,
      status: params.status,
      subject: params.subject ?? null,
      error_message: params.errorMessage ?? null,
      provider_message_id: params.providerMessageId ?? null,
    });
  } catch {
    // Non-blocking audit log insert
  }
}

export async function loadRecentAutomationLogs(limit = 30) {
  const db = await getDb();
  if (!db) return [];
  const { data, error } = await db
    .from("automation_logs")
    .select("id, client_id, event_type, channel, recipient, status, subject, error_message, provider_message_id, created_at")
    .order("created_at", { ascending: false })
    .limit(limit);
  return error || !Array.isArray(data) ? [] : data;
}

export async function sendUnifiedEmail(params: {
  to: string;
  subject: string;
  html: string;
  text?: string | undefined;
  eventType?: string | undefined;
  clientId?: string | null | undefined;
}): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const apiKey = await getIntegrationValue("RESEND_API_KEY");
  if (!apiKey) {
    await logAutomation({
      clientId: params.clientId,
      eventType: params.eventType || "email",
      channel: "email",
      recipient: params.to,
      status: "skipped",
      subject: params.subject,
      errorMessage: "RESEND_API_KEY not configured",
    });
    return { ok: false, error: "Resend API Key is not configured yet in /admin/integrations." };
  }
  const from = (await getIntegrationValue("EMAIL_FROM")) || "AYMO DIGITAL <no-reply@aymo.digital>";

  try {
    const resp = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [params.to],
        subject: params.subject,
        html: params.html,
        ...(params.text ? { text: params.text } : {}),
      }),
    });
    const json = (await resp.json().catch(() => ({}))) as { id?: string; message?: string };
    if (!resp.ok) {
      const msg = json.message || `Resend returned HTTP ${resp.status}`;
      await logAutomation({
        clientId: params.clientId,
        eventType: params.eventType || "email",
        channel: "email",
        recipient: params.to,
        status: "failed",
        subject: params.subject,
        errorMessage: msg,
      });
      return { ok: false, error: msg };
    }
    await logAutomation({
      clientId: params.clientId,
      eventType: params.eventType || "email",
      channel: "email",
      recipient: params.to,
      status: "sent",
      subject: params.subject,
      providerMessageId: json.id,
    });
    return { ok: true, id: json.id || "sent" };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Email send failed";
    await logAutomation({
      clientId: params.clientId,
      eventType: params.eventType || "email",
      channel: "email",
      recipient: params.to,
      status: "failed",
      subject: params.subject,
      errorMessage: msg,
    });
    return { ok: false, error: msg };
  }
}

export async function sendWhatsAppMessage(params: {
  to: string;
  body: string;
  eventType?: string | undefined;
  clientId?: string | null | undefined;
}): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const [token, phoneNumberId, defaultCC] = await Promise.all([
    getIntegrationValue("WHATSAPP_ACCESS_TOKEN"),
    getIntegrationValue("WHATSAPP_PHONE_NUMBER_ID"),
    getIntegrationValue("WHATSAPP_DEFAULT_COUNTRY_CODE"),
  ]);
  const normalized = normalizeWhatsAppNumber(params.to, defaultCC || "92");

  if (!token || !phoneNumberId) {
    await logAutomation({
      clientId: params.clientId,
      eventType: params.eventType || "whatsapp",
      channel: "whatsapp",
      recipient: normalized || params.to,
      status: "skipped",
      errorMessage: "Meta WhatsApp credentials not configured",
    });
    return {
      ok: false,
      error: "Add WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID inside /admin/integrations first.",
    };
  }

  if (!normalized || normalized.length < 10) {
    return { ok: false, error: "Invalid WhatsApp recipient phone number." };
  }

  try {
    const resp = await fetch(
      `https://graph.facebook.com/v21.0/${encodeURIComponent(phoneNumberId)}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: normalized,
          type: "text",
          text: { body: params.body },
        }),
      },
    );
    const json = (await resp.json().catch(() => ({}))) as {
      messages?: { id?: string }[];
      error?: { message?: string };
    };
    if (!resp.ok) {
      const msg = json.error?.message || `Meta WhatsApp API returned HTTP ${resp.status}`;
      await logAutomation({
        clientId: params.clientId,
        eventType: params.eventType || "whatsapp",
        channel: "whatsapp",
        recipient: normalized,
        status: "failed",
        errorMessage: msg,
      });
      return { ok: false, error: msg };
    }
    const msgId = json.messages?.[0]?.id || "sent";
    await logAutomation({
      clientId: params.clientId,
      eventType: params.eventType || "whatsapp",
      channel: "whatsapp",
      recipient: normalized,
      status: "sent",
      providerMessageId: msgId,
    });
    return { ok: true, id: msgId };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "WhatsApp request failed";
    await logAutomation({
      clientId: params.clientId,
      eventType: params.eventType || "whatsapp",
      channel: "whatsapp",
      recipient: normalized,
      status: "failed",
      errorMessage: msg,
    });
    return { ok: false, error: msg };
  }
}

export async function triggerClientLifecycleNotification(params: {
  clientId?: string | null | undefined;
  clientName: string;
  clientEmail?: string | null | undefined;
  clientPhone?: string | null | undefined;
  event: "new_client" | "project_started" | "invoice_issued" | "milestone_ready" | "contract_signed";
  projectTitle?: string | undefined;
  extraNote?: string | undefined;
}) {
  const safeName = params.clientName.trim() || "Client";
  const portalUrl = "https://aymo.digital/clients";

  const copyMap: Record<typeof params.event, { subject: string; message: string }> = {
    new_client: {
      subject: `Welcome to AYMO DIGITAL — Your Client Portal Is Ready`,
      message: `Hi ${safeName}, welcome to AYMO DIGITAL! Your project workspace is now active. Sign in anytime to track progress, documents, and messages: ${portalUrl}${params.extraNote ? `\n\n${params.extraNote}` : ""}`,
    },
    project_started: {
      subject: `Project Started: ${params.projectTitle || "Your AYMO Project"}`,
      message: `Hi ${safeName}, great news! Work has officially started on ${params.projectTitle || "your project"}. Track live milestones and communicate directly with our team here: ${portalUrl}${params.extraNote ? `\n\n${params.extraNote}` : ""}`,
    },
    invoice_issued: {
      subject: `New Invoice Issued — AYMO DIGITAL`,
      message: `Hi ${safeName}, a new invoice has been posted to your AYMO DIGITAL portal. Review details and payment instructions here: ${portalUrl}/billing${params.extraNote ? `\n\n${params.extraNote}` : ""}`,
    },
    milestone_ready: {
      subject: `Milestone Ready for Your Review — AYMO DIGITAL`,
      message: `Hi ${safeName}, a milestone on ${params.projectTitle || "your project"} is ready for review & approval. Open your portal: ${portalUrl}/projects`,
    },
    contract_signed: {
      subject: `Agreement Signed & Recorded — AYMO DIGITAL`,
      message: `Hi ${safeName}, thank you! Your signed agreement has been permanently recorded in your AYMO DIGITAL vault.${params.extraNote ? ` Reference: ${params.extraNote}` : ""}`,
    },
  };

  const copy = copyMap[params.event];
  const results: {
    email?: { ok: boolean; error?: string };
    whatsapp?: { ok: boolean; error?: string };
  } = {};

  if (params.clientEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(params.clientEmail.trim())) {
    const escapedText = copy.message.replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\n/g, "<br/>");
    results.email = await sendUnifiedEmail({
      to: params.clientEmail.trim(),
      subject: copy.subject,
      text: copy.message,
      html: `<div style="font-family:system-ui,-apple-system,sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #e5e0d8;border-radius:16px;background:#faf8f5;color:#261a14;"><h2 style="margin:0 0 12px;font-size:18px;">${copy.subject}</h2><p style="margin:0 0 20px;font-size:14px;line-height:1.6;">${escapedText}</p><a href="${portalUrl}" style="display:inline-block;padding:10px 18px;border-radius:10px;background:#261a14;color:#ffffff;text-decoration:none;font-size:13px;font-weight:600;">Open Client Portal</a></div>`,
      eventType: params.event,
      clientId: params.clientId,
    });
  }

  if (params.clientPhone && params.clientPhone.replace(/\D/g, "").length >= 9) {
    results.whatsapp = await sendWhatsAppMessage({
      to: params.clientPhone,
      body: copy.message,
      eventType: params.event,
      clientId: params.clientId,
    });
  }

  return results;
}
