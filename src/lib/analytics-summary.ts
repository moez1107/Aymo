import {
  ANALYTICS_EVENTS,
  CONVERSION_SUBMIT_EVENTS,
  HIGH_INTENT_EVENTS,
  LIVE_ANALYTICS_WINDOW_MS,
} from "./analytics-config.ts";

export interface AnalyticsEventRow {
  path: string;
  event: string;
  session_id: string | null;
  meta: Record<string, unknown> | null;
  created_at: string;
  referrer: string | null;
}

export interface AnalyticsLeadRow {
  kind: string;
  name: string;
  email: string;
  phone: string | null;
  service: string | null;
  source: string;
  created_at: string;
}

export interface LiveVisitorItem {
  sessionId: string;
  path: string;
  device: string;
  browser: string;
  os: string;
  country: string | null;
  city: string | null;
  source: string;
  title: string;
  lastSeen: string;
  secondsAgo: number;
  lastEvent: string;
  hasIntent: boolean;
}

export interface PageRankRow {
  path: string;
  views: number;
  uniqueVisitors: number;
  whatsappClicks: number;
  bookingClicks: number;
  quoteClicks: number;
  engaged: number;
}

export interface SourceRankRow {
  source: string;
  views: number;
  uniqueVisitors: number;
  intentClicks: number;
  conversions: number;
}

export interface TrendBucket {
  label: string;
  views: number;
  visitors: number;
  intent: number;
  leads: number;
}

export interface ActivityFeedItem {
  created_at: string;
  event: string;
  path: string;
  device: string;
  browser: string;
  source: string;
  country: string | null;
  detail: string;
}

export interface AnalyticsSummaryPayload {
  ok: boolean;
  days: number;
  generatedAt: string;
  live: LiveVisitorItem[];
  kpis: {
    liveNow: number;
    liveMobile: number;
    liveDesktop: number;
    liveTablet: number;
    uniqueVisitors: number;
    pageViews: number;
    contactVisits: number;
    whatsappClicks: number;
    bookingClicks: number;
    bookingSubmits: number;
    quoteClicks: number;
    quoteSubmits: number;
    callClicks: number;
    emailClicks: number;
    newsletterSignups: number;
    consultationSubmits: number;
    totalLeads: number;
    totalIntentClicks: number;
    conversionRate: number;
    fbAdVisits: number;
    googleAdVisits: number;
    engagedCount: number;
    scroll75Count: number;
  };
  funnel: { label: string; count: number; pct: number }[];
  pages: PageRankRow[];
  services: [string, number][];
  serviceDemand: [string, number][];
  blogs: [string, number][];
  sources: SourceRankRow[];
  leadSources: [string, number][];
  campaigns: [string, number][];
  whatsappPlacements: [string, number][];
  devices: [string, number][];
  browsers: [string, number][];
  operatingSystems: [string, number][];
  countries: [string, number][];
  cities: [string, number][];
  topEvents: [string, number][];
  trend: TrendBucket[];
  recentActivity: ActivityFeedItem[];
  recentLeads: AnalyticsLeadRow[];
  diagnostics: {
    serverKeyReady: boolean;
    eventsError: string | null;
    leadsErrors: string[];
  };
}

function strMeta(meta: Record<string, unknown> | null, key: string, fallback = ""): string {
  const val = meta?.[key];
  return typeof val === "string" && val.trim() ? val.trim() : fallback;
}

function sortedEntries(map: Map<string, number>, limit = 12): [string, number][] {
  return [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit);
}

function inc(map: Map<string, number>, key: string | null | undefined): void {
  const k = (key ?? "").trim();
  if (!k) return;
  map.set(k, (map.get(k) ?? 0) + 1);
}

export function buildAnalyticsSummary(params: {
  days: number;
  nowMs?: number;
  liveRows: AnalyticsEventRow[];
  periodRows: AnalyticsEventRow[];
  leads: AnalyticsLeadRow[];
  diagnostics: AnalyticsSummaryPayload["diagnostics"];
}): AnalyticsSummaryPayload {
  const { days, liveRows, periodRows, leads, diagnostics } = params;
  const nowMs = params.nowMs ?? Date.now();
  const liveCutoff = nowMs - LIVE_ANALYTICS_WINDOW_MS;

  // 1. Live active visitors (unique sessions seen in the last 2 minutes)
  const liveMap = new Map<string, LiveVisitorItem>();
  const intentSessions = new Set<string>();
  for (const row of liveRows) {
    const ts = Date.parse(row.created_at);
    if (!Number.isFinite(ts) || ts < liveCutoff) continue;
    const sid = row.session_id || "anon";
    if (HIGH_INTENT_EVENTS.has(row.event) || CONVERSION_SUBMIT_EVENTS.has(row.event)) {
      intentSessions.add(sid);
    }
    if (!liveMap.has(sid)) {
      liveMap.set(sid, {
        sessionId: sid,
        path: row.path,
        device: strMeta(row.meta, "device", "desktop"),
        browser: strMeta(row.meta, "browser", "Unknown"),
        os: strMeta(row.meta, "os", "Unknown"),
        country: strMeta(row.meta, "country") || null,
        city: strMeta(row.meta, "city") || null,
        source: strMeta(row.meta, "source", "direct"),
        title: strMeta(row.meta, "title", ""),
        lastSeen: row.created_at,
        secondsAgo: Math.max(0, Math.round((nowMs - ts) / 1000)),
        lastEvent: row.event,
        hasIntent: false,
      });
    }
  }
  const live: LiveVisitorItem[] = [...liveMap.values()].map((item) => ({
    ...item,
    hasIntent: intentSessions.has(item.sessionId),
  }));

  const liveMobile = live.filter((v) => v.device === "mobile").length;
  const liveDesktop = live.filter((v) => v.device === "desktop").length;
  const liveTablet = live.filter((v) => v.device === "tablet").length;

  // 2. Period aggregations
  const nonHeartbeat = periodRows.filter((e) => e.event !== ANALYTICS_EVENTS.HEARTBEAT);
  const views = nonHeartbeat.filter((e) => e.event === ANALYTICS_EVENTS.PAGE_VIEW);
  const uniqueVisitorSet = new Set<string>();
  const serviceExplorerSet = new Set<string>();
  const contactExplorerSet = new Set<string>();
  const intentVisitorSet = new Set<string>();
  const submitVisitorSet = new Set<string>();

  const pageMap = new Map<
    string,
    {
      views: number;
      sessions: Set<string>;
      wa: number;
      book: number;
      quote: number;
      engaged: number;
    }
  >();
  const sourceMap = new Map<
    string,
    { views: number; sessions: Set<string>; intent: number; conversions: number }
  >();

  const serviceViews = new Map<string, number>();
  const blogReads = new Map<string, number>();
  const campaigns = new Map<string, number>();
  const waPlacements = new Map<string, number>();
  const devices = new Map<string, number>();
  const browsers = new Map<string, number>();
  const operatingSystems = new Map<string, number>();
  const countries = new Map<string, number>();
  const cities = new Map<string, number>();
  const eventCounts = new Map<string, number>();

  let contactVisits = 0;
  let whatsappClicks = 0;
  let bookingClicks = 0;
  let bookingSubmits = 0;
  let quoteClicks = 0;
  let quoteSubmits = 0;
  let callClicks = 0;
  let emailClicks = 0;
  let newsletterSignups = 0;
  let consultationSubmits = 0;
  let fbAdVisits = 0;
  let googleAdVisits = 0;
  let engagedCount = 0;
  let scroll75Count = 0;

  const ensurePage = (path: string) => {
    let p = pageMap.get(path);
    if (!p) {
      p = { views: 0, sessions: new Set(), wa: 0, book: 0, quote: 0, engaged: 0 };
      pageMap.set(path, p);
    }
    return p;
  };

  const ensureSource = (source: string) => {
    let s = sourceMap.get(source);
    if (!s) {
      s = { views: 0, sessions: new Set(), intent: 0, conversions: 0 };
      sourceMap.set(source, s);
    }
    return s;
  };

  for (const row of nonHeartbeat) {
    const sid = row.session_id || "";
    const src = strMeta(row.meta, "source", "direct").toLowerCase();
    inc(eventCounts, row.event);

    const pEntry = ensurePage(row.path);
    const sEntry = ensureSource(src);
    if (sid) {
      uniqueVisitorSet.add(sid);
      sEntry.sessions.add(sid);
    }

    if (row.event === ANALYTICS_EVENTS.PAGE_VIEW) {
      pEntry.views += 1;
      if (sid) pEntry.sessions.add(sid);
      sEntry.views += 1;

      inc(devices, strMeta(row.meta, "device", "desktop"));
      inc(browsers, strMeta(row.meta, "browser"));
      inc(operatingSystems, strMeta(row.meta, "os"));
      inc(countries, strMeta(row.meta, "country"));
      inc(cities, strMeta(row.meta, "city"));
      inc(campaigns, strMeta(row.meta, "campaign"));

      if (row.meta?.["fbclid"] || src === "facebook_ads" || src === "instagram_ads") fbAdVisits += 1;
      if (row.meta?.["gclid"] || src === "google_ads") googleAdVisits += 1;

      if (row.path === "/contact") {
        contactVisits += 1;
        if (sid) contactExplorerSet.add(sid);
      }
      if (row.path === "/services" || row.path.startsWith("/services/") || row.path === "/work") {
        if (sid) serviceExplorerSet.add(sid);
      }
      if (row.path.startsWith("/services/") && row.path !== "/services") {
        inc(serviceViews, row.path.replace("/services/", ""));
      }
      if (row.path.startsWith("/blog/") && !row.path.startsWith("/blog/category/")) {
        inc(blogReads, row.path.replace("/blog/", ""));
      }
    } else if (row.event === ANALYTICS_EVENTS.CONTACT_VISIT) {
      if (sid) contactExplorerSet.add(sid);
    } else if (row.event === ANALYTICS_EVENTS.WHATSAPP_CLICK) {
      whatsappClicks += 1;
      pEntry.wa += 1;
      sEntry.intent += 1;
      if (sid) intentVisitorSet.add(sid);
      inc(waPlacements, strMeta(row.meta, "placement", "page_body"));
    } else if (row.event === ANALYTICS_EVENTS.BOOKING_CLICK) {
      bookingClicks += 1;
      pEntry.book += 1;
      sEntry.intent += 1;
      if (sid) intentVisitorSet.add(sid);
    } else if (row.event === ANALYTICS_EVENTS.QUOTE_CLICK) {
      quoteClicks += 1;
      pEntry.quote += 1;
      sEntry.intent += 1;
      if (sid) intentVisitorSet.add(sid);
    } else if (row.event === ANALYTICS_EVENTS.CALL_CLICK) {
      callClicks += 1;
      sEntry.intent += 1;
      if (sid) intentVisitorSet.add(sid);
    } else if (row.event === ANALYTICS_EVENTS.EMAIL_CLICK) {
      emailClicks += 1;
      sEntry.intent += 1;
      if (sid) intentVisitorSet.add(sid);
    } else if (row.event === ANALYTICS_EVENTS.BOOKING_SUBMIT) {
      bookingSubmits += 1;
      sEntry.conversions += 1;
      if (sid) submitVisitorSet.add(sid);
    } else if (row.event === ANALYTICS_EVENTS.QUOTE_SUBMIT) {
      quoteSubmits += 1;
      sEntry.conversions += 1;
      if (sid) submitVisitorSet.add(sid);
    } else if (row.event === ANALYTICS_EVENTS.CONTACT_SUBMIT) {
      sEntry.conversions += 1;
      if (sid) submitVisitorSet.add(sid);
    } else if (row.event === ANALYTICS_EVENTS.NEWSLETTER_SIGNUP) {
      newsletterSignups += 1;
      sEntry.conversions += 1;
      if (sid) submitVisitorSet.add(sid);
    } else if (row.event === ANALYTICS_EVENTS.CONSULTATION_SUBMIT) {
      consultationSubmits += 1;
      sEntry.conversions += 1;
      if (sid) submitVisitorSet.add(sid);
    } else if (row.event === ANALYTICS_EVENTS.ENGAGED_45S) {
      engagedCount += 1;
      pEntry.engaged += 1;
    } else if (row.event === ANALYTICS_EVENTS.SCROLL_75) {
      scroll75Count += 1;
      pEntry.engaged += 1;
    }
  }

  // Fallback contact count if contact_visit events were logged without matching page_view
  if (contactVisits === 0) {
    contactVisits = eventCounts.get(ANALYTICS_EVENTS.CONTACT_VISIT) ?? 0;
  }

  const totalIntentClicks = whatsappClicks + bookingClicks + quoteClicks + callClicks + emailClicks;
  const uniqueVisitors = uniqueVisitorSet.size;
  const totalLeads = leads.length;
  const conversionBase = Math.max(uniqueVisitors, 1);
  const conversionRate =
    uniqueVisitors > 0 ? Math.min(100, Math.round(((totalLeads + totalIntentClicks) / conversionBase) * 1000) / 10) : 0;

  // 3. Trend buckets (hourly for 1d, daily for 7d/30d/90d)
  const bucketMap = new Map<string, { views: number; visitors: Set<string>; intent: number; leads: number }>();
  const bucketKey = (iso: string): string => {
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return "—";
    if (days <= 1) {
      return `${String(dt.getUTCHours()).padStart(2, "0")}:00`;
    }
    return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}-${String(dt.getUTCDate()).padStart(2, "0")}`;
  };

  if (days <= 1) {
    for (let h = 23; h >= 0; h--) {
      const dt = new Date(nowMs - h * 3600_000);
      const k = `${String(dt.getUTCHours()).padStart(2, "0")}:00`;
      bucketMap.set(k, { views: 0, visitors: new Set(), intent: 0, leads: 0 });
    }
  } else {
    for (let d = days - 1; d >= 0; d--) {
      const dt = new Date(nowMs - d * 86400_000);
      const k = `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}-${String(dt.getUTCDate()).padStart(2, "0")}`;
      bucketMap.set(k, { views: 0, visitors: new Set(), intent: 0, leads: 0 });
    }
  }

  for (const row of nonHeartbeat) {
    const k = bucketKey(row.created_at);
    const b = bucketMap.get(k);
    if (!b) continue;
    if (row.event === ANALYTICS_EVENTS.PAGE_VIEW) {
      b.views += 1;
      if (row.session_id) b.visitors.add(row.session_id);
    } else if (HIGH_INTENT_EVENTS.has(row.event)) {
      b.intent += 1;
    }
  }
  for (const l of leads) {
    const k = bucketKey(l.created_at);
    const b = bucketMap.get(k);
    if (b) b.leads += 1;
  }

  const trend: TrendBucket[] = [...bucketMap.entries()].map(([label, v]) => ({
    label: days <= 1 ? label : label.slice(5),
    views: v.views,
    visitors: v.visitors.size,
    intent: v.intent,
    leads: v.leads,
  }));

  // 4. Top ranking pages
  const pages: PageRankRow[] = [...pageMap.entries()]
    .map(([path, v]) => ({
      path,
      views: v.views,
      uniqueVisitors: v.sessions.size,
      whatsappClicks: v.wa,
      bookingClicks: v.book,
      quoteClicks: v.quote,
      engaged: v.engaged,
    }))
    .filter((p) => p.views > 0 || p.whatsappClicks > 0 || p.bookingClicks > 0 || p.quoteClicks > 0)
    .sort((a, b) => b.views - a.views || b.whatsappClicks + b.bookingClicks - (a.whatsappClicks + a.bookingClicks))
    .slice(0, 20);

  // 5. Traffic sources ranked
  const sources: SourceRankRow[] = [...sourceMap.entries()]
    .map(([source, s]) => ({
      source,
      views: s.views,
      uniqueVisitors: s.sessions.size,
      intentClicks: s.intent,
      conversions: s.conversions,
    }))
    .sort((a, b) => b.views - a.views || b.intentClicks - a.intentClicks)
    .slice(0, 12);

  // 6. Funnel
  const funnelRaw = [
    { label: "Total Visitors", count: uniqueVisitors },
    { label: "Explored Services / Work", count: serviceExplorerSet.size },
    { label: "Visited Contact / Booking", count: contactExplorerSet.size },
    { label: "Clicked WhatsApp / Call / Book / Quote", count: intentVisitorSet.size },
    { label: "Submitted Form / Lead", count: Math.max(submitVisitorSet.size, totalLeads) },
  ];
  const funnelTop = Math.max(funnelRaw[0]?.count ?? 0, 1);
  const funnel = funnelRaw.map((step) => ({
    ...step,
    pct: uniqueVisitors > 0 ? Math.min(100, Math.round((step.count / funnelTop) * 100)) : 0,
  }));

  // 7. Lead breakdowns
  const leadSourcesMap = new Map<string, number>();
  const serviceDemandMap = new Map<string, number>();
  for (const l of leads) {
    inc(leadSourcesMap, l.source);
    inc(serviceDemandMap, l.service);
  }

  // 8. Recent live activity stream
  const recentActivity: ActivityFeedItem[] = nonHeartbeat.slice(0, 60).map((row) => ({
    created_at: row.created_at,
    event: row.event,
    path: row.path,
    device: strMeta(row.meta, "device", "desktop"),
    browser: strMeta(row.meta, "browser", "Unknown"),
    source: strMeta(row.meta, "source", "direct"),
    country: strMeta(row.meta, "country") || null,
    detail:
      strMeta(row.meta, "label") ||
      strMeta(row.meta, "service") ||
      strMeta(row.meta, "placement") ||
      strMeta(row.meta, "title") ||
      "",
  }));

  return {
    ok: true,
    days,
    generatedAt: new Date(nowMs).toISOString(),
    live: live.slice(0, 30),
    kpis: {
      liveNow: live.length,
      liveMobile,
      liveDesktop,
      liveTablet,
      uniqueVisitors,
      pageViews: views.length,
      contactVisits,
      whatsappClicks,
      bookingClicks,
      bookingSubmits,
      quoteClicks,
      quoteSubmits,
      callClicks,
      emailClicks,
      newsletterSignups,
      consultationSubmits,
      totalLeads,
      totalIntentClicks,
      conversionRate,
      fbAdVisits,
      googleAdVisits,
      engagedCount,
      scroll75Count,
    },
    funnel,
    pages,
    services: sortedEntries(serviceViews, 10),
    serviceDemand: sortedEntries(serviceDemandMap, 10),
    blogs: sortedEntries(blogReads, 10),
    sources,
    leadSources: sortedEntries(leadSourcesMap, 10),
    campaigns: sortedEntries(campaigns, 10),
    whatsappPlacements: sortedEntries(waPlacements, 8),
    devices: sortedEntries(devices, 6),
    browsers: sortedEntries(browsers, 8),
    operatingSystems: sortedEntries(operatingSystems, 8),
    countries: sortedEntries(countries, 10),
    cities: sortedEntries(cities, 10),
    topEvents: sortedEntries(eventCounts, 12),
    trend,
    recentActivity,
    recentLeads: leads.slice(0, 100),
    diagnostics,
  };
}
