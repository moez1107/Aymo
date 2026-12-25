import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  CalendarCheck,
  Download,
  Eye,
  FileText,
  Flame,
  Globe,
  Info,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  Monitor,
  Pause,
  Phone,
  Play,
  Radio,
  RefreshCw,
  Smartphone,
  Tablet,
  Target,
  TrendingUp,
  Trophy,
  Users,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { adminAuthedFetch } from "@/lib/admin-auth-fetch";
import { formatEventLabel } from "@/lib/analytics-config";
import type { AnalyticsSummaryPayload } from "@/lib/analytics-summary";

export const Route = createFileRoute("/_authenticated/admin/analytics")({
  head: () => ({
    meta: [
      { title: "Live Analytics — AYMO Admin" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AnalyticsPage,
});

const RANGE_OPTIONS = [
  { days: 1, label: "Today (24h)" },
  { days: 7, label: "7 Days" },
  { days: 30, label: "30 Days" },
  { days: 90, label: "90 Days" },
];

const EVENT_FILTERS = [
  { key: "all", label: "All Actions" },
  { key: "intent", label: "WhatsApp / Book / Call / Quote" },
  { key: "submits", label: "Form Submissions" },
  { key: "page_view", label: "Page Views" },
];

const INTENT_SET = new Set([
  "whatsapp_click",
  "booking_click",
  "quote_click",
  "call_click",
  "email_click",
  "contact_visit",
]);
const SUBMIT_SET = new Set([
  "booking_submit",
  "contact_submit",
  "quote_submit",
  "newsletter_signup",
  "consultation_submit",
]);

function downloadCsv(filename: string, rows: (string | number | null | undefined)[][]) {
  const esc = (v: string | number | null | undefined) => {
    const s = String(v ?? "");
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = rows.map((r) => r.map(esc).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function eventBadgeClass(event: string): string {
  if (event === "whatsapp_click") return "bg-emerald-100 text-emerald-800 border-emerald-200";
  if (event === "booking_submit" || event === "booking_click")
    return "bg-indigo-100 text-indigo-800 border-indigo-200";
  if (event === "quote_submit" || event === "quote_click")
    return "bg-violet-100 text-violet-800 border-violet-200";
  if (event === "contact_submit" || event === "contact_visit" || event === "consultation_submit")
    return "bg-amber-100 text-amber-800 border-amber-200";
  if (event === "call_click" || event === "email_click")
    return "bg-sky-100 text-sky-800 border-sky-200";
  return "bg-sand text-espresso/75 border-espresso/10";
}

function DeviceIcon({ device, className = "h-3.5 w-3.5" }: { device: string; className?: string }) {
  if (device === "mobile") return <Smartphone className={className} />;
  if (device === "tablet") return <Tablet className={className} />;
  return <Monitor className={className} />;
}

function AnalyticsPage() {
  const [days, setDays] = useState(7);
  const [data, setData] = useState<AnalyticsSummaryPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [livePaused, setLivePaused] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [eventFilter, setEventFilter] = useState("all");
  const [lastUpdated, setLastUpdated] = useState<string>("");

  const fetchSummary = useCallback(
    async (opts: { silent?: boolean } = {}) => {
      if (opts.silent) setRefreshing(true);
      else setLoading(true);
      try {
        const res = await adminAuthedFetch(`/api/admin-analytics/summary?days=${days}`);
        const json = (await res.json().catch(() => ({}))) as AnalyticsSummaryPayload & {
          error?: string;
        };
        if (!res.ok || !json.ok) {
          setError(json.error || `Failed to load analytics (HTTP ${res.status})`);
          return;
        }
        setError(null);
        setData(json);
        setLastUpdated(new Date().toLocaleTimeString());
      } catch (err) {
        setError(err instanceof Error ? err.message : "Network error loading live analytics.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [days],
  );

  useEffect(() => {
    void fetchSummary();
  }, [fetchSummary]);

  // Real-time 5-second auto-refresh while live mode is active
  useEffect(() => {
    if (livePaused) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void fetchSummary({ silent: true });
      }
    }, 5_000);
    return () => window.clearInterval(id);
  }, [fetchSummary, livePaused]);

  const filteredActivity = useMemo(() => {
    const list = data?.recentActivity ?? [];
    if (eventFilter === "all") return list;
    if (eventFilter === "intent") return list.filter((i) => INTENT_SET.has(i.event));
    if (eventFilter === "submits") return list.filter((i) => SUBMIT_SET.has(i.event));
    return list.filter((i) => i.event === eventFilter);
  }, [data?.recentActivity, eventFilter]);

  const k = data?.kpis;
  const liveVisitors = data?.live ?? [];

  const handleExportPages = () => {
    if (!data) return;
    downloadCsv(`aymo-top-pages-${days}d.csv`, [
      ["Rank", "Path", "Views", "Unique Visitors", "WhatsApp Clicks", "Booking Clicks", "Quote Clicks", "Engaged Signals"],
      ...data.pages.map((p, idx) => [
        idx + 1,
        p.path,
        p.views,
        p.uniqueVisitors,
        p.whatsappClicks,
        p.bookingClicks,
        p.quoteClicks,
        p.engaged,
      ]),
    ]);
  };

  const handleExportLeads = () => {
    if (!data) return;
    downloadCsv(`aymo-leads-${days}d.csv`, [
      ["Date", "Type", "Name", "Email", "Phone", "Service", "Source"],
      ...data.recentLeads.map((l) => [
        l.created_at,
        l.kind,
        l.name,
        l.email,
        l.phone ?? "",
        l.service ?? "",
        l.source,
      ]),
    ]);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-display text-2xl font-black text-espresso">Live Analytics</h1>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
              <span className="h-2 w-2 rounded-full bg-emerald-500 motion-safe:animate-pulse" />
              {livePaused ? "Paused" : "Live · 5s"}
            </span>
          </div>
          <p className="mt-0.5 text-sm text-foreground/60">
            Real-time visitors, ranking pages, WhatsApp clicks, contact visits, bookings, quotes, and lead conversions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex gap-1 rounded-full border border-espresso/15 bg-white p-1">
            {RANGE_OPTIONS.map((opt) => (
              <button
                key={opt.days}
                type="button"
                onClick={() => setDays(opt.days)}
                className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                  days === opt.days
                    ? "bg-espresso text-white"
                    : "text-espresso/70 hover:bg-sand"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setLivePaused((p) => !p)}
            className="inline-flex items-center gap-1.5 rounded-full border border-espresso/15 bg-white px-3 py-2 text-xs font-bold text-espresso transition hover:bg-sand"
            title={livePaused ? "Resume live polling" : "Pause live polling"}
          >
            {livePaused ? <Play className="h-3.5 w-3.5 text-emerald-600" /> : <Pause className="h-3.5 w-3.5" />}
            {livePaused ? "Resume" : "Pause"}
          </button>

          <button
            type="button"
            onClick={() => void fetchSummary({ silent: true })}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-full border border-espresso/15 bg-white px-3 py-2 text-xs font-bold text-espresso transition hover:bg-sand disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Diagnostics / error banners */}
      {error && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-red-300 bg-red-50 p-4 text-xs text-red-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-bold">Could not load live analytics</p>
            <p className="mt-0.5">{error}</p>
          </div>
        </div>
      )}

      {data && (!data.diagnostics.serverKeyReady || data.diagnostics.eventsError) && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-bold">Database connection notice</p>
            <p className="mt-0.5">
              {data.diagnostics.eventsError ||
                "Set SUPABASE_URL and SUPABASE_SECRET_KEY in your hosting environment to read live analytics."}
            </p>
          </div>
        </div>
      )}

      {/* Live Radar Hero */}
      <div className="rounded-3xl border border-emerald-300/80 bg-gradient-to-br from-emerald-50 via-white to-teal-50/70 p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <span className="relative flex h-5 w-5 shrink-0">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-5 w-5 rounded-full bg-emerald-500" />
            </span>
            <div>
              <p className="font-display text-5xl font-black leading-none text-espresso">
                {k?.liveNow ?? 0}
              </p>
              <p className="mt-1 text-xs font-bold uppercase tracking-widest text-emerald-800">
                People live on your website right now
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-2xl border border-emerald-200 bg-white px-3.5 py-2 text-xs font-bold text-espresso shadow-xs">
              <Smartphone className="h-4 w-4 text-emerald-600" />
              {k?.liveMobile ?? 0} Mobile
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-2xl border border-emerald-200 bg-white px-3.5 py-2 text-xs font-bold text-espresso shadow-xs">
              <Monitor className="h-4 w-4 text-indigo-600" />
              {k?.liveDesktop ?? 0} Desktop
            </span>
            {(k?.liveTablet ?? 0) > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-2xl border border-emerald-200 bg-white px-3.5 py-2 text-xs font-bold text-espresso shadow-xs">
                <Tablet className="h-4 w-4 text-violet-600" />
                {k?.liveTablet ?? 0} Tablet
              </span>
            )}
          </div>

          <div className="text-right text-[11px] text-espresso/60">
            <p className="font-semibold">Active in last 2 minutes</p>
            {lastUpdated && <p>Updated {lastUpdated}</p>}
          </div>
        </div>

        {liveVisitors.length > 0 ? (
          <div className="mt-5 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
            {liveVisitors.map((v) => (
              <div
                key={v.sessionId}
                className="flex flex-col gap-1.5 rounded-2xl border border-emerald-200/80 bg-white/95 p-3.5 shadow-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-mono text-xs font-bold text-espresso" title={v.path}>
                    {v.path}
                  </span>
                  <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                    {v.secondsAgo < 5 ? "Just now" : `${v.secondsAgo}s ago`}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-foreground/65">
                  <span className="inline-flex items-center gap-1 capitalize font-semibold text-espresso/80">
                    <DeviceIcon device={v.device} className="h-3.5 w-3.5 text-cocoa" />
                    {v.device} · {v.os} · {v.browser}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-sand px-2 py-0.5 text-[10px] font-bold uppercase text-espresso/75">
                    {v.source}
                  </span>
                  {(v.city || v.country) && (
                    <span className="inline-flex items-center gap-0.5">
                      <MapPin className="h-3 w-3" />
                      {[v.city, v.country].filter(Boolean).join(", ")}
                    </span>
                  )}
                  {v.hasIntent && (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                      <Flame className="h-3 w-3" />
                      High Intent
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-4 flex items-center gap-2 rounded-2xl border border-dashed border-emerald-300 bg-white/70 px-4 py-3 text-xs text-espresso/70">
            <Info className="h-4 w-4 shrink-0 text-emerald-700" />
            <span>
              No active visitor pings in the last 2 minutes. Open your public website on a phone or incognito tab (with this updated code published) — it will appear here within ~5 seconds.
            </span>
          </div>
        )}
      </div>

      {loading && !data ? (
        <div className="grid place-items-center rounded-3xl border border-espresso/10 bg-white p-16">
          <Loader2 className="h-7 w-7 animate-spin text-cocoa" />
        </div>
      ) : data && k ? (
        <>
          {/* Primary Traffic & Action KPIs */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard icon={Users} label="Unique Visitors" value={k.uniqueVisitors} sub={`${k.pageViews.toLocaleString()} total page views`} accent="indigo" />
            <KpiCard icon={MessageCircle} label="WhatsApp Clicks" value={k.whatsappClicks} sub="Floating + mobile bar + links" accent="emerald" />
            <KpiCard icon={CalendarCheck} label="Contact & Booking Visits" value={k.contactVisits} sub={`${k.bookingClicks} booking CTA · ${k.bookingSubmits} booked`} accent="amber" />
            <KpiCard icon={Target} label="Total Leads & Submits" value={k.totalLeads} sub={`${k.conversionRate}% intent+lead rate`} accent="violet" />
          </div>

          {/* Secondary Micro-Conversion KPIs */}
          <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
            <MiniKpi icon={CalendarCheck} label="Booking Clicks" value={k.bookingClicks} />
            <MiniKpi icon={FileText} label="Quote Clicks" value={k.quoteClicks} />
            <MiniKpi icon={Phone} label="Phone Calls" value={k.callClicks} />
            <MiniKpi icon={Mail} label="Email Clicks" value={k.emailClicks} />
            <MiniKpi icon={Activity} label="FB/IG Ad Visits" value={k.fbAdVisits} />
            <MiniKpi icon={Flame} label="Engaged 45s+" value={k.engagedCount} />
          </div>

          {/* Trend Chart + Conversion Funnel */}
          <div className="grid gap-4 lg:grid-cols-3">
            <div className="rounded-3xl border border-espresso/10 bg-white p-5 lg:col-span-2">
              <div className="mb-4 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-display font-black text-espresso">
                  <TrendingUp className="h-4 w-4 text-cocoa" />
                  Traffic & Conversion Intent Trend
                </div>
                <span className="text-[11px] font-semibold text-foreground/50">
                  Views · Intent Clicks · Leads
                </span>
              </div>
              <div className="h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.trend}>
                    <defs>
                      <linearGradient id="gradViews" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="gradIntent" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.32} />
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="#6b7280" />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} stroke="#6b7280" />
                    <Tooltip
                      contentStyle={{
                        borderRadius: 12,
                        border: "1px solid rgba(15,23,42,0.1)",
                        fontSize: 12,
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="views"
                      name="Page Views"
                      stroke="#6366f1"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#gradViews)"
                    />
                    <Area
                      type="monotone"
                      dataKey="intent"
                      name="WhatsApp/Book/Call Clicks"
                      stroke="#10b981"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#gradIntent)"
                    />
                    <Area
                      type="monotone"
                      dataKey="leads"
                      name="Leads & Bookings"
                      stroke="#f59e0b"
                      strokeWidth={2}
                      fillOpacity={0}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-3xl border border-espresso/10 bg-white p-5">
              <div className="mb-4 flex items-center gap-2 font-display font-black text-espresso">
                <Target className="h-4 w-4 text-cocoa" />
                Conversion Funnel
              </div>
              <div className="space-y-3.5">
                {data.funnel.map((step, idx) => (
                  <div key={step.label}>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="font-semibold text-espresso">
                        {idx + 1}. {step.label}
                      </span>
                      <span className="font-bold text-espresso/80">
                        {step.count} <span className="font-normal text-foreground/50">({step.pct}%)</span>
                      </span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-sand">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-500 transition-all duration-500"
                        style={{ width: `${Math.max(step.count > 0 ? 6 : 0, step.pct)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Top Ranking Pages Table */}
          <div className="overflow-hidden rounded-3xl border border-espresso/10 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-espresso/10 px-5 py-4">
              <div className="flex items-center gap-2 font-display font-black text-espresso">
                <Trophy className="h-4 w-4 text-amber-500" />
                Top Ranking Pages (By Views & Conversion Actions)
              </div>
              <button
                type="button"
                onClick={handleExportPages}
                className="inline-flex items-center gap-1.5 rounded-full border border-espresso/15 px-3 py-1.5 text-xs font-bold text-espresso transition hover:bg-sand"
              >
                <Download className="h-3.5 w-3.5" />
                Export CSV
              </button>
            </div>
            {data.pages.length === 0 ? (
              <p className="p-8 text-center text-xs text-foreground/50">No page views recorded in this period yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-sand/60 text-left text-[11px] font-bold uppercase tracking-wider text-espresso/70">
                    <tr>
                      <th className="px-4 py-2.5">#</th>
                      <th className="px-4 py-2.5">Page</th>
                      <th className="px-4 py-2.5 text-right">Views</th>
                      <th className="px-4 py-2.5 text-right">Visitors</th>
                      <th className="px-4 py-2.5 text-right">WhatsApp</th>
                      <th className="px-4 py-2.5 text-right">Booking</th>
                      <th className="px-4 py-2.5 text-right">Quote</th>
                      <th className="px-4 py-2.5 text-right">Engaged</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-espresso/6">
                    {data.pages.map((p, idx) => (
                      <tr key={p.path} className="hover:bg-sand/30">
                        <td className="px-4 py-2.5 text-xs font-bold text-foreground/50">{idx + 1}</td>
                        <td className="px-4 py-2.5">
                          <a
                            href={p.path}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-mono text-xs font-bold text-espresso hover:text-cocoa hover:underline"
                          >
                            {p.path}
                            <ArrowUpRight className="h-3 w-3 opacity-50" />
                          </a>
                        </td>
                        <td className="px-4 py-2.5 text-right font-bold text-espresso">{p.views}</td>
                        <td className="px-4 py-2.5 text-right text-espresso/75">{p.uniqueVisitors}</td>
                        <td className="px-4 py-2.5 text-right">
                          {p.whatsappClicks > 0 ? (
                            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800">
                              {p.whatsappClicks}
                            </span>
                          ) : (
                            <span className="text-foreground/30">0</span>
                          )}
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          {p.bookingClicks > 0 ? (
                            <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-bold text-indigo-800">
                              {p.bookingClicks}
                            </span>
                          ) : (
                            <span className="text-foreground/30">0</span>
                          )}
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          {p.quoteClicks > 0 ? (
                            <span className="rounded-full bg-violet-100 px-2 py-0.5 text-xs font-bold text-violet-800">
                              {p.quoteClicks}
                            </span>
                          ) : (
                            <span className="text-foreground/30">0</span>
                          )}
                        </td>
                        <td className="px-4 py-2.5 text-right text-xs text-espresso/70">{p.engaged}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Traffic Sources & Live Activity Stream */}
          <div className="grid gap-4 lg:grid-cols-2">
            {/* Traffic Sources */}
            <div className="overflow-hidden rounded-3xl border border-espresso/10 bg-white">
              <div className="flex items-center gap-2 border-b border-espresso/10 px-5 py-4 font-display font-black text-espresso">
                <Globe className="h-4 w-4 text-cocoa" />
                Traffic Sources & Conversions
              </div>
              {data.sources.length === 0 ? (
                <p className="p-8 text-center text-xs text-foreground/50">No traffic source data yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-sand/60 text-left text-[10px] font-bold uppercase tracking-wider text-espresso/70">
                      <tr>
                        <th className="px-4 py-2">Source</th>
                        <th className="px-3 py-2 text-right">Views</th>
                        <th className="px-3 py-2 text-right">Users</th>
                        <th className="px-3 py-2 text-right">Intent</th>
                        <th className="px-4 py-2 text-right">Submits</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-espresso/6">
                      {data.sources.map((s) => (
                        <tr key={s.source}>
                          <td className="px-4 py-2.5 font-bold capitalize text-espresso">{s.source.replace(/_/g, " ")}</td>
                          <td className="px-3 py-2.5 text-right font-semibold text-espresso">{s.views}</td>
                          <td className="px-3 py-2.5 text-right text-foreground/70">{s.uniqueVisitors}</td>
                          <td className="px-3 py-2.5 text-right font-bold text-emerald-700">{s.intentClicks}</td>
                          <td className="px-4 py-2.5 text-right font-bold text-indigo-700">{s.conversions}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Real-Time Activity Feed */}
            <div className="overflow-hidden rounded-3xl border border-espresso/10 bg-white">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-espresso/10 px-5 py-3.5">
                <div className="flex items-center gap-2 font-display font-black text-espresso">
                  <Radio className="h-4 w-4 text-emerald-600" />
                  Live Action Feed
                </div>
                <div className="flex flex-wrap gap-1">
                  {EVENT_FILTERS.map((f) => (
                    <button
                      key={f.key}
                      type="button"
                      onClick={() => setEventFilter(f.key)}
                      className={`rounded-full px-2.5 py-1 text-[10px] font-bold transition ${
                        eventFilter === f.key
                          ? "bg-espresso text-white"
                          : "bg-sand text-espresso/70 hover:bg-sand/80"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="max-h-[340px] divide-y divide-espresso/6 overflow-y-auto">
                {filteredActivity.length === 0 ? (
                  <p className="p-8 text-center text-xs text-foreground/50">No matching events yet.</p>
                ) : (
                  filteredActivity.map((ev, i) => (
                    <div key={`${ev.created_at}-${i}`} className="flex items-start justify-between gap-3 px-4 py-2.5 text-xs">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold ${eventBadgeClass(ev.event)}`}>
                            {formatEventLabel(ev.event)}
                          </span>
                          <span className="truncate font-mono text-[11px] font-semibold text-espresso">
                            {ev.path}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-[10px] text-foreground/60">
                          <span className="inline-flex items-center gap-1 capitalize">
                            <DeviceIcon device={ev.device} className="h-3 w-3" />
                            {ev.device} · {ev.browser}
                          </span>
                          <span className="uppercase">{ev.source}</span>
                          {ev.country && <span>{ev.country}</span>}
                          {ev.detail && <span className="truncate text-espresso/80">· {ev.detail}</span>}
                        </div>
                      </div>
                      <span className="shrink-0 text-[10px] text-foreground/50">
                        {new Date(ev.created_at).toLocaleTimeString()}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Breakdown Panels Grid */}
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <Panel icon={Radio} title="Top Viewed Services" rows={data.services} empty="No service page views yet" />
            <Panel icon={Trophy} title="Requested Services (Leads)" rows={data.serviceDemand} empty="No service leads yet" />
            <Panel icon={MessageCircle} title="WhatsApp Click Locations" rows={data.whatsappPlacements} empty="No WhatsApp clicks yet" />
            <Panel icon={Smartphone} title="Devices" rows={data.devices} empty="No visits yet" />
            <Panel icon={Monitor} title="Browsers & Operating Systems" rows={[...data.browsers, ...data.operatingSystems].slice(0, 10)} empty="No browser data yet" />
            <Panel icon={MapPin} title="Countries" rows={data.countries} empty="No country headers yet" />
            <Panel icon={FileText} title="Top Read Blog Posts" rows={data.blogs} empty="No blog reads yet" />
            <Panel icon={Flame} title="All Tracked Events" rows={data.topEvents.map(([ev, c]) => [formatEventLabel(ev), c])} empty="No events yet" />
            <Panel icon={Target} title="Lead Sources" rows={data.leadSources} empty="No leads yet" />
          </div>

          {/* Recent Leads Table */}
          <div className="overflow-hidden rounded-3xl border border-espresso/10 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-espresso/10 px-5 py-4">
              <div className="font-display font-black text-espresso">
                Recent Leads, Bookings & Quotes ({data.recentLeads.length})
              </div>
              <button
                type="button"
                onClick={handleExportLeads}
                className="inline-flex items-center gap-1.5 rounded-full border border-espresso/15 px-3 py-1.5 text-xs font-bold text-espresso transition hover:bg-sand"
              >
                <Download className="h-3.5 w-3.5" />
                Export CSV
              </button>
            </div>
            {data.recentLeads.length === 0 ? (
              <p className="p-8 text-center text-sm text-foreground/50">No leads submitted in this period.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-sand/60 text-left text-xs font-bold uppercase tracking-wider text-espresso/70">
                    <tr>
                      <th className="px-4 py-2.5">Date</th>
                      <th className="px-4 py-2.5">Type</th>
                      <th className="px-4 py-2.5">Name</th>
                      <th className="px-4 py-2.5">Email</th>
                      <th className="px-4 py-2.5">WhatsApp</th>
                      <th className="px-4 py-2.5">Service</th>
                      <th className="px-4 py-2.5">Source</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-espresso/6">
                    {data.recentLeads.slice(0, 100).map((l, i) => (
                      <tr key={i} className="hover:bg-sand/30">
                        <td className="px-4 py-2.5 text-xs text-espresso/60">
                          {new Date(l.created_at).toLocaleString()}
                        </td>
                        <td className="px-4 py-2.5 text-xs font-semibold">{l.kind}</td>
                        <td className="px-4 py-2.5 font-semibold text-espresso">{l.name}</td>
                        <td className="px-4 py-2.5">
                          <a className="text-cocoa underline" href={`mailto:${l.email}`}>
                            {l.email}
                          </a>
                        </td>
                        <td className="px-4 py-2.5">
                          {l.phone ? (
                            <a
                              className="inline-flex items-center gap-1 font-semibold text-emerald-700 underline"
                              href={`https://wa.me/${l.phone.replace(/\D/g, "")}`}
                              target="_blank"
                              rel="noreferrer"
                            >
                              {l.phone}
                            </a>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="px-4 py-2.5 text-xs">{l.service || "—"}</td>
                        <td className="px-4 py-2.5 text-xs capitalize">{l.source}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      ) : null}
    </div>
  );
}

function KpiCard({
  icon: Icon,
  label,
  value,
  sub,
  accent,
}: {
  icon: typeof Eye;
  label: string;
  value: number;
  sub: string;
  accent: "indigo" | "emerald" | "amber" | "violet";
}) {
  const styles = {
    indigo: "bg-indigo-50 text-indigo-700",
    emerald: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
    violet: "bg-violet-50 text-violet-700",
  }[accent];
  return (
    <div className="rounded-3xl border border-espresso/10 bg-white p-5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-foreground/60">{label}</span>
        <span className={`grid h-8 w-8 place-items-center rounded-2xl ${styles}`}>
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <p className="mt-3 font-display text-3xl font-black text-espresso">{value.toLocaleString()}</p>
      <p className="mt-1 text-[11px] text-foreground/55">{sub}</p>
    </div>
  );
}

function MiniKpi({ icon: Icon, label, value }: { icon: typeof Eye; label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-espresso/10 bg-white px-4 py-3">
      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-foreground/60">
        <Icon className="h-3.5 w-3.5 text-cocoa" />
        <span className="truncate">{label}</span>
      </div>
      <p className="mt-1.5 font-display text-xl font-black text-espresso">{value.toLocaleString()}</p>
    </div>
  );
}

function Panel({
  icon: Icon,
  title,
  rows,
  empty,
}: {
  icon: typeof Eye;
  title: string;
  rows: [string, number][];
  empty: string;
}) {
  const max = rows[0]?.[1] ?? 1;
  return (
    <div className="rounded-3xl border border-espresso/10 bg-white p-5">
      <div className="mb-3 flex items-center gap-2 font-display text-sm font-black text-espresso">
        <Icon className="h-4 w-4 text-cocoa" />
        {title}
      </div>
      {rows.length === 0 ? (
        <p className="py-6 text-center text-xs text-foreground/50">{empty}</p>
      ) : (
        <ul className="space-y-2.5">
          {rows.map(([k, v]) => (
            <li key={k}>
              <div className="flex justify-between gap-2 text-xs">
                <span className="truncate font-semibold capitalize text-espresso">
                  {k.replace(/_/g, " ")}
                </span>
                <span className="shrink-0 font-bold text-espresso/75">{v}</span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-sand">
                <div
                  className="h-1.5 rounded-full bg-cocoa transition-all duration-300"
                  style={{ width: `${Math.max(4, (v / max) * 100)}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
