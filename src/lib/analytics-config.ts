/**
 * Shared first-party live analytics engine (client + server + unit tests).
 * Privacy-safe: never stores raw visitor IP addresses.
 */

export const LIVE_ANALYTICS_WINDOW_MS = 2 * 60 * 1000;
export const HEARTBEAT_INTERVAL_MS = 20_000;

export const INTERNAL_ANALYTICS_PREFIX =
  /^\/(admin|clients|staff|manager|departments|portal|auth|dev-auth|seo-auth|gd-auth|smm-auth|pm-auth|api)(?:\/|$)/i;

export const ANALYTICS_EVENTS = {
  PAGE_VIEW: "page_view",
  HEARTBEAT: "heartbeat",
  CONTACT_VISIT: "contact_visit",
  SERVICE_VIEW: "service_view",
  BLOG_READ: "blog_read",
  WHATSAPP_CLICK: "whatsapp_click",
  BOOKING_CLICK: "booking_click",
  BOOKING_SUBMIT: "booking_submit",
  CONTACT_SUBMIT: "contact_submit",
  QUOTE_CLICK: "quote_click",
  QUOTE_SUBMIT: "quote_submit",
  CALL_CLICK: "call_click",
  EMAIL_CLICK: "email_click",
  NEWSLETTER_SIGNUP: "newsletter_signup",
  SCROLL_75: "scroll_75",
  ENGAGED_45S: "engaged_45s",
  SOCIAL_CLICK: "social_click",
  CONSULTATION_SUBMIT: "consultation_submit",
} as const;

export const EVENT_LABELS: Record<string, string> = {
  page_view: "Page View",
  heartbeat: "Active Heartbeat",
  contact_visit: "Contact Page Visit",
  service_view: "Service View",
  blog_read: "Blog Read",
  whatsapp_click: "WhatsApp Click",
  booking_click: "Booking CTA Click",
  booking_submit: "Booking Submitted",
  contact_submit: "Contact Form Submitted",
  quote_click: "Quote CTA Click",
  quote_submit: "Quote Submitted",
  call_click: "Phone Call Click",
  email_click: "Email Click",
  newsletter_signup: "Newsletter Signup",
  scroll_75: "Scrolled 75%",
  engaged_45s: "Engaged 45s+",
  social_click: "Social Link Click",
  consultation_submit: "Quick Consult Submitted",
};

export const HIGH_INTENT_EVENTS = new Set<string>([
  ANALYTICS_EVENTS.WHATSAPP_CLICK,
  ANALYTICS_EVENTS.BOOKING_CLICK,
  ANALYTICS_EVENTS.QUOTE_CLICK,
  ANALYTICS_EVENTS.CALL_CLICK,
  ANALYTICS_EVENTS.EMAIL_CLICK,
]);

export const CONVERSION_SUBMIT_EVENTS = new Set<string>([
  ANALYTICS_EVENTS.BOOKING_SUBMIT,
  ANALYTICS_EVENTS.CONTACT_SUBMIT,
  ANALYTICS_EVENTS.QUOTE_SUBMIT,
  ANALYTICS_EVENTS.NEWSLETTER_SIGNUP,
  ANALYTICS_EVENTS.CONSULTATION_SUBMIT,
]);

export function isPrivateAnalyticsPath(pathname: string): boolean {
  const clean = (pathname || "/").split("?")[0] || "/";
  return INTERNAL_ANALYTICS_PREFIX.test(clean);
}

export function normalizeAnalyticsPath(raw: string): string {
  const clean = (raw || "/").trim().split("?")[0]?.split("#")[0] || "/";
  const withLeading = clean.startsWith("/") ? clean : `/${clean}`;
  if (withLeading.length > 1 && withLeading.endsWith("/")) {
    return withLeading.slice(0, -1).slice(0, 300);
  }
  return withLeading.slice(0, 300);
}

export interface ParsedUaInfo {
  device: "mobile" | "tablet" | "desktop";
  browser: string;
  os: string;
  isBot: boolean;
}

const BOT_RE =
  /bot|crawler|spider|slurp|bingpreview|facebookexternalhit|whatsapp|telegrambot|twitterbot|linkedinbot|embedly|lighthouse|headlesschrome|prerender|pingdom|uptimerobot|aymo-pixel-verifier/i;

export function parseUserAgentInfo(ua: string | null | undefined): ParsedUaInfo {
  const raw = (ua ?? "").trim();
  if (!raw) {
    return { device: "desktop", browser: "Unknown", os: "Unknown", isBot: false };
  }

  const isBot = BOT_RE.test(raw);
  const isTablet = /ipad|tablet|playbook|silk|(android(?!.*mobi))/i.test(raw);
  const isMobile =
    !isTablet &&
    /mobi|iphone|ipod|android|blackberry|iemobile|opera mini|windows phone/i.test(raw);
  const device: ParsedUaInfo["device"] = isTablet ? "tablet" : isMobile ? "mobile" : "desktop";

  let os = "Other";
  if (/windows nt/i.test(raw)) os = "Windows";
  else if (/android/i.test(raw)) os = "Android";
  else if (/iphone|ipad|ipod/i.test(raw)) os = "iOS";
  else if (/mac os x|macintosh/i.test(raw)) os = "macOS";
  else if (/linux/i.test(raw)) os = "Linux";
  else if (/cros/i.test(raw)) os = "ChromeOS";

  let browser = "Other";
  if (/edg\//i.test(raw)) browser = "Edge";
  else if (/opr\/|opera/i.test(raw)) browser = "Opera";
  else if (/samsungbrowser/i.test(raw)) browser = "Samsung Internet";
  else if (/instagram/i.test(raw)) browser = "Instagram In-App";
  else if (/fban|fbav/i.test(raw)) browser = "Facebook In-App";
  else if (/tiktok|bytedance/i.test(raw)) browser = "TikTok In-App";
  else if (/chrome|crios/i.test(raw)) browser = "Chrome";
  else if (/firefox|fxios/i.test(raw)) browser = "Firefox";
  else if (/safari/i.test(raw)) browser = "Safari";

  return { device, browser, os, isBot };
}

export function resolveTrafficSource(
  search: string,
  referrer: string,
  currentHost: string,
): {
  source: string;
  medium?: string;
  campaign?: string;
  fbclid?: string;
  gclid?: string;
} {
  let q: URLSearchParams;
  try {
    q = new URLSearchParams(search || "");
  } catch {
    q = new URLSearchParams();
  }

  let refHost = "";
  if (referrer) {
    try {
      refHost = new URL(referrer).hostname.replace(/^www\./i, "").toLowerCase();
    } catch {
      refHost = "";
    }
  }
  const ownHost = (currentHost || "").replace(/^www\./i, "").toLowerCase();

  let source = (q.get("utm_source") || "").trim().toLowerCase();
  const medium = (q.get("utm_medium") || "").trim().toLowerCase();
  const campaign = (q.get("utm_campaign") || "").trim();
  const fbclid = (q.get("fbclid") || "").trim();
  const gclid = (q.get("gclid") || "").trim();

  if (!source) {
    if (fbclid) source = "facebook_ads";
    else if (gclid) source = "google_ads";
    else if (/facebook\.com|fb\.com|fb\.me/i.test(refHost)) source = "facebook";
    else if (/instagram\.com/i.test(refHost)) source = "instagram";
    else if (/google\./i.test(refHost)) source = "google";
    else if (/bing\./i.test(refHost)) source = "bing";
    else if (/linkedin\.com|lnkd\.in/i.test(refHost)) source = "linkedin";
    else if (/t\.co|twitter\.com|x\.com/i.test(refHost)) source = "x_twitter";
    else if (/tiktok\.com/i.test(refHost)) source = "tiktok";
    else if (/whatsapp\.com|wa\.me/i.test(refHost)) source = "whatsapp";
    else if (/youtube\.com|youtu\.be/i.test(refHost)) source = "youtube";
    else if (/pinterest\./i.test(refHost)) source = "pinterest";
    else if (refHost && refHost !== ownHost) source = refHost;
    else source = "direct";
  }

  const out: {
    source: string;
    medium?: string;
    campaign?: string;
    fbclid?: string;
    gclid?: string;
  } = { source: source.slice(0, 60) };
  if (medium) out.medium = medium.slice(0, 60);
  if (campaign) out.campaign = campaign.slice(0, 100);
  if (fbclid) out.fbclid = fbclid.slice(0, 120);
  if (gclid) out.gclid = gclid.slice(0, 120);
  return out;
}

export function extractGeoFromHeaders(headers: Headers): {
  country: string | null;
  city: string | null;
  region: string | null;
} {
  const country =
    headers.get("x-vercel-ip-country") ||
    headers.get("cf-ipcountry") ||
    headers.get("x-country-code") ||
    headers.get("x-appengine-country") ||
    null;
  const rawCity =
    headers.get("x-vercel-ip-city") ||
    headers.get("cf-ipcity") ||
    headers.get("x-appengine-city") ||
    null;
  const rawRegion =
    headers.get("x-vercel-ip-country-region") ||
    headers.get("cf-region") ||
    null;

  const decode = (v: string | null) => {
    if (!v) return null;
    try {
      return decodeURIComponent(v).trim().slice(0, 80) || null;
    } catch {
      return v.trim().slice(0, 80) || null;
    }
  };

  const cleanCountry = country && country !== "XX" && country !== "ZZ" ? country.trim().toUpperCase().slice(0, 8) : null;
  return {
    country: cleanCountry,
    city: decode(rawCity),
    region: decode(rawRegion),
  };
}

export function sanitizeAnalyticsMeta(input: unknown): Record<string, string | number | boolean> {
  if (!input || typeof input !== "object" || Array.isArray(input)) return {};
  const out: Record<string, string | number | boolean> = {};
  const entries = Object.entries(input as Record<string, unknown>).slice(0, 24);
  for (const [rawKey, value] of entries) {
    const key = rawKey.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 40);
    if (!key) continue;
    if (typeof value === "string") {
      out[key] = value.trim().slice(0, 240);
    } else if (typeof value === "number" && Number.isFinite(value)) {
      out[key] = value;
    } else if (typeof value === "boolean") {
      out[key] = value;
    }
  }
  return out;
}

export function classifyLinkClick(
  href: string,
  origin?: string,
): { event: string; target?: string; mode?: string } | null {
  const raw = (href || "").trim();
  if (!raw || raw.startsWith("#") || raw.startsWith("javascript:")) return null;

  if (/wa\.me\/|api\.whatsapp\.com\/send/i.test(raw)) {
    return { event: ANALYTICS_EVENTS.WHATSAPP_CLICK, target: raw.slice(0, 180) };
  }
  if (/^tel:/i.test(raw)) {
    return { event: ANALYTICS_EVENTS.CALL_CLICK, target: raw.replace(/^tel:/i, "").slice(0, 40) };
  }
  if (/^mailto:/i.test(raw)) {
    const mailTarget = raw.replace(/^mailto:/i, "").split("?")[0]?.slice(0, 120) || "";
    return { event: ANALYTICS_EVENTS.EMAIL_CLICK, ...(mailTarget ? { target: mailTarget } : {}) };
  }

  try {
    const parsed = new URL(raw, origin || "https://aymo.digital");
    const host = parsed.hostname.replace(/^www\./i, "").toLowerCase();
    const isInternal = !origin || parsed.origin === origin || host === "aymo.digital";

    if (isInternal) {
      const path = normalizeAnalyticsPath(parsed.pathname);
      const mode = (parsed.searchParams.get("mode") || "").toLowerCase();
      if (path === "/contact") {
        if (mode === "booking" || mode === "book" || mode === "call") {
          return { event: ANALYTICS_EVENTS.BOOKING_CLICK, mode: "booking" };
        }
        if (mode === "quote") {
          return { event: ANALYTICS_EVENTS.QUOTE_CLICK, mode: "quote" };
        }
      }
      return null;
    }

    if (/instagram\.com|facebook\.com|linkedin\.com|tiktok\.com|twitter\.com|x\.com|youtube\.com/i.test(host)) {
      return { event: ANALYTICS_EVENTS.SOCIAL_CLICK, target: host };
    }
  } catch {
    return null;
  }

  return null;
}

export function formatEventLabel(event: string): string {
  return EVENT_LABELS[event] ?? event.replace(/_/g, " ");
}
