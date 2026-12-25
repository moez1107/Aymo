import { createFileRoute } from "@tanstack/react-router";
import {
  extractGeoFromHeaders,
  isPrivateAnalyticsPath,
  normalizeAnalyticsPath,
  parseUserAgentInfo,
  sanitizeAnalyticsMeta,
} from "@/lib/analytics-config";
import {
  getSupabaseServerKey,
  getSupabaseServerUrl,
  isSupabaseServerReady,
} from "@/integrations/supabase/server-env";

const rateMap = new Map<string, { count: number; resetAt: number }>();

function allowSession(key: string): boolean {
  const now = Date.now();
  const entry = rateMap.get(key);
  if (!entry || entry.resetAt < now) {
    if (rateMap.size > 5000) rateMap.clear();
    rateMap.set(key, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (entry.count >= 120) return false;
  entry.count += 1;
  return true;
}

function getAnonFallbackConfig(): { url: string; key: string } {
  const env = typeof process !== "undefined" ? process.env : undefined;
  const trim = (v: string | undefined) => {
    const t = (v ?? "").trim();
    return (t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))
      ? t.slice(1, -1).trim()
      : t;
  };
  return {
    url: trim(env?.["VITE_SUPABASE_URL"] ?? env?.["SUPABASE_URL"]),
    key: trim(env?.["VITE_SUPABASE_PUBLISHABLE_KEY"] ?? env?.["SUPABASE_PUBLISHABLE_KEY"]),
  };
}

export const Route = createFileRoute("/api/analytics/event")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const text = await request.text();
          if (!text || text.length > 8192) {
            return Response.json({ ok: false, error: "Invalid payload size" }, { status: 400 });
          }

          let body: Record<string, unknown>;
          try {
            body = JSON.parse(text) as Record<string, unknown>;
          } catch {
            return Response.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
          }

          const rawEvent = typeof body["event"] === "string" ? body["event"].trim() : "";
          const event = rawEvent.replace(/[^a-zA-Z0-9_.-]/g, "").slice(0, 60);
          if (!event) {
            return Response.json({ ok: false, error: "Missing event name" }, { status: 400 });
          }

          const rawPath = typeof body["path"] === "string" ? body["path"] : "/";
          const path = normalizeAnalyticsPath(rawPath);
          if (isPrivateAnalyticsPath(path)) {
            return Response.json({ ok: true, skipped: "private_path" }, { status: 200 });
          }

          const ua = request.headers.get("user-agent") || "";
          const uaInfo = parseUserAgentInfo(ua);
          if (uaInfo.isBot) {
            return Response.json({ ok: true, skipped: "bot" }, { status: 200 });
          }

          const sessionId = (typeof body["session_id"] === "string" ? body["session_id"] : "")
            .replace(/[^a-zA-Z0-9_-]/g, "")
            .slice(0, 64);

          if (!allowSession(sessionId || "anon")) {
            return Response.json({ ok: false, error: "Rate limited" }, { status: 429 });
          }

          const referrer =
            typeof body["referrer"] === "string" ? body["referrer"].trim().slice(0, 400) : "";

          const geo = extractGeoFromHeaders(request.headers);
          const clientMeta = sanitizeAnalyticsMeta(body["meta"]);

          const enrichedMeta: Record<string, string | number | boolean> = {
            ...clientMeta,
            device:
              typeof clientMeta["device"] === "string" && clientMeta["device"]
                ? clientMeta["device"]
                : uaInfo.device,
            browser: uaInfo.browser,
            os: uaInfo.os,
          };
          if (geo.country) enrichedMeta["country"] = geo.country;
          if (geo.city) enrichedMeta["city"] = geo.city;
          if (geo.region) enrichedMeta["region"] = geo.region;

          const row = {
            path,
            event,
            session_id: sessionId || null,
            referrer,
            meta: enrichedMeta,
          };

          // Prefer server secret key; fall back cleanly to anon publishable key if needed.
          const serverReady = isSupabaseServerReady();
          const url = serverReady ? getSupabaseServerUrl() : getAnonFallbackConfig().url;
          const key = serverReady ? getSupabaseServerKey() : getAnonFallbackConfig().key;

          if (!url || !key) {
            return Response.json(
              { ok: false, error: "Supabase environment not configured" },
              { status: 503 },
            );
          }

          const headers: Record<string, string> = {
            apikey: key,
            "content-type": "application/json",
            Prefer: "return=minimal",
          };
          if (serverReady) {
            headers["Authorization"] = `Bearer ${key}`;
          }

          const resp = await fetch(`${url}/rest/v1/analytics_events`, {
            method: "POST",
            headers,
            body: JSON.stringify(row),
          });

          if (!resp.ok) {
            const errText = await resp.text().catch(() => "");
            return Response.json(
              { ok: false, error: errText.slice(0, 200) || `Insert failed (${resp.status})` },
              { status: 502 },
            );
          }

          return Response.json(
            { ok: true },
            { status: 200, headers: { "cache-control": "no-store" } },
          );
        } catch (err) {
          return Response.json(
            { ok: false, error: err instanceof Error ? err.message : "Analytics error" },
            { status: 500 },
          );
        }
      },
    },
  },
});
