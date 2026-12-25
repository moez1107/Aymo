import { createFileRoute } from "@tanstack/react-router";
import { authorizeAdminBearer } from "@/lib/backup.server";
import { isSupabaseServerReady } from "@/integrations/supabase/server-env";
import { LIVE_ANALYTICS_WINDOW_MS } from "@/lib/analytics-config";
import {
  buildAnalyticsSummary,
  type AnalyticsEventRow,
  type AnalyticsLeadRow,
} from "@/lib/analytics-summary";

export const Route = createFileRoute("/api/admin-analytics/summary")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const auth = await authorizeAdminBearer(request);
        if (!auth.ok) {
          return Response.json({ ok: false, error: auth.error }, { status: auth.status });
        }

        const url = new URL(request.url);
        const rawDays = Number(url.searchParams.get("days") || "7");
        const days = [1, 7, 30, 90].includes(rawDays) ? rawDays : 7;

        const nowMs = Date.now();
        const liveSince = new Date(nowMs - LIVE_ANALYTICS_WINDOW_MS).toISOString();
        const periodSince = new Date(nowMs - days * 86400_000).toISOString();

        const serverKeyReady = isSupabaseServerReady();
        if (!serverKeyReady) {
          return Response.json(
            buildAnalyticsSummary({
              days,
              nowMs,
              liveRows: [],
              periodRows: [],
              leads: [],
              diagnostics: {
                serverKeyReady: false,
                eventsError: "Missing SUPABASE_SECRET_KEY / SUPABASE_URL in server environment.",
                leadsErrors: [],
              },
            }),
            { status: 200, headers: { "cache-control": "no-store" } },
          );
        }

        const { supabaseAdmin } = await import("@/integrations/supabase/legacy-client.server");

        const [liveRes, evRes, ldRes, qrRes, bkRes, cmRes, nlRes] = await Promise.all([
          supabaseAdmin
            .from("analytics_events")
            .select("path, event, session_id, meta, created_at, referrer")
            .gte("created_at", liveSince)
            .order("created_at", { ascending: false })
            .limit(2000),
          supabaseAdmin
            .from("analytics_events")
            .select("path, event, session_id, meta, created_at, referrer")
            .gte("created_at", periodSince)
            .neq("event", "heartbeat")
            .order("created_at", { ascending: false })
            .limit(20000),
          supabaseAdmin
            .from("leads")
            .select("name, email, phone, service, source, created_at")
            .gte("created_at", periodSince)
            .order("created_at", { ascending: false })
            .limit(500),
          supabaseAdmin
            .from("quote_requests")
            .select("name, email, phone, service, created_at")
            .gte("created_at", periodSince)
            .order("created_at", { ascending: false })
            .limit(500),
          supabaseAdmin
            .from("bookings")
            .select("name, email, phone, service, created_at")
            .gte("created_at", periodSince)
            .order("created_at", { ascending: false })
            .limit(500),
          supabaseAdmin
            .from("contact_messages")
            .select("name, email, subject, created_at")
            .gte("created_at", periodSince)
            .order("created_at", { ascending: false })
            .limit(500),
          supabaseAdmin
            .from("newsletter_subscribers")
            .select("email, source, created_at")
            .gte("created_at", periodSince)
            .order("created_at", { ascending: false })
            .limit(500),
        ]);

        const leadsErrors: string[] = [];
        if (ldRes.error) leadsErrors.push(`leads: ${ldRes.error.message}`);
        if (qrRes.error) leadsErrors.push(`quote_requests: ${qrRes.error.message}`);
        if (bkRes.error) leadsErrors.push(`bookings: ${bkRes.error.message}`);
        if (cmRes.error) leadsErrors.push(`contact_messages: ${cmRes.error.message}`);
        if (nlRes.error) leadsErrors.push(`newsletter: ${nlRes.error.message}`);

        const leads: AnalyticsLeadRow[] = [
          ...((ldRes.data ?? []) as {
            name: string;
            email: string;
            phone: string | null;
            service: string | null;
            source: string;
            created_at: string;
          }[]).map((r) => ({
            kind: "CRM Lead",
            name: r.name,
            email: r.email,
            phone: r.phone,
            service: r.service,
            source: r.source || "manual",
            created_at: r.created_at,
          })),
          ...((qrRes.data ?? []) as {
            name: string;
            email: string;
            phone: string | null;
            service: string | null;
            created_at: string;
          }[]).map((r) => ({
            kind: "Quote Request",
            name: r.name,
            email: r.email,
            phone: r.phone,
            service: r.service,
            source: "quote form",
            created_at: r.created_at,
          })),
          ...((bkRes.data ?? []) as {
            name: string;
            email: string;
            phone: string | null;
            service: string | null;
            created_at: string;
          }[]).map((r) => ({
            kind: "Booking",
            name: r.name,
            email: r.email,
            phone: r.phone,
            service: r.service,
            source: "booking form",
            created_at: r.created_at,
          })),
          ...((cmRes.data ?? []) as {
            name: string;
            email: string;
            subject: string | null;
            created_at: string;
          }[]).map((r) => ({
            kind: "Contact Message",
            name: r.name,
            email: r.email,
            phone: null,
            service: r.subject,
            source: "contact form",
            created_at: r.created_at,
          })),
          ...((nlRes.data ?? []) as {
            email: string;
            source: string;
            created_at: string;
          }[]).map((r) => ({
            kind: "Newsletter",
            name: "—",
            email: r.email,
            phone: null,
            service: null,
            source: r.source || "newsletter",
            created_at: r.created_at,
          })),
        ].sort((a, b) => b.created_at.localeCompare(a.created_at));

        const payload = buildAnalyticsSummary({
          days,
          nowMs,
          liveRows: (liveRes.data as AnalyticsEventRow[]) ?? [],
          periodRows: (evRes.data as AnalyticsEventRow[]) ?? [],
          leads,
          diagnostics: {
            serverKeyReady: true,
            eventsError: liveRes.error?.message ?? evRes.error?.message ?? null,
            leadsErrors,
          },
        });

        return Response.json(payload, {
          status: 200,
          headers: { "cache-control": "no-store" },
        });
      },
    },
  },
});
