/**
 * Canonical Meta Pixel configuration & zero-value guard utilities.
 * Never send `value: 0`, negative numbers, NaN, or empty strings to Meta Ads —
 * Meta penalizes campaigns and lowers Event Match Quality for invalid values.
 */

export const DEFAULT_META_PIXEL_ID = "1173663635364748";

export const ALLOWED_CURRENCIES = new Set([
  "PKR",
  "USD",
  "GBP",
  "EUR",
  "AED",
  "SAR",
  "CAD",
  "AUD",
]);

export const INTERNAL_ROUTE_PREFIXES = [
  "/admin",
  "/staff",
  "/clients",
  "/manager",
  "/portal",
  "/auth",
  "/dev-auth",
  "/gd-auth",
  "/pm-auth",
  "/seo-auth",
  "/smm-auth",
  "/api",
];

export function isValidMetaPixelId(raw: string | null | undefined): boolean {
  if (!raw) return false;
  return /^\d{10,20}$/.test(raw.trim());
}

export function getActiveMetaPixelId(): string {
  const fromEnv =
    typeof import.meta !== "undefined" && import.meta.env
      ? (import.meta.env["VITE_META_PIXEL_ID"] as string | undefined)
      : undefined;
  const trimmed = (fromEnv ?? "").trim();
  return isValidMetaPixelId(trimmed) ? trimmed : DEFAULT_META_PIXEL_ID;
}

export function isInternalTrackingPath(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  const clean = pathname.toLowerCase();
  return INTERNAL_ROUTE_PREFIXES.some(
    (prefix) => clean === prefix || clean.startsWith(`${prefix}/`),
  );
}

/**
 * Returns a strictly positive finite number rounded to 2 decimals, or undefined.
 * Ensures zero-value (`0`), negative, NaN, null, or Infinity values NEVER fire to Meta.
 */
export function sanitizeEventValue(raw: unknown): number | undefined {
  if (raw === null || raw === undefined || raw === "") return undefined;
  const num = typeof raw === "number" ? raw : Number(String(raw).replace(/,/g, "").trim());
  if (!Number.isFinite(num) || num <= 0) return undefined;
  return Math.round(num * 100) / 100;
}

export function sanitizeCurrency(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  const upper = raw.trim().toUpperCase();
  return ALLOWED_CURRENCIES.has(upper) ? upper : undefined;
}

/**
 * Removes undefined, null, empty strings, empty arrays, and ensures `currency`
 * is ONLY included when a strictly positive `value` is present (and vice-versa).
 */
export function cleanMetaPayload(raw: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  const value = sanitizeEventValue(raw["value"]);
  const currency = sanitizeCurrency(raw["currency"]);

  for (const [k, v] of Object.entries(raw)) {
    if (k === "value" || k === "currency") continue;
    if (v === undefined || v === null) continue;
    if (typeof v === "string") {
      const t = v.trim();
      if (!t) continue;
      out[k] = t.slice(0, 240);
      continue;
    }
    if (typeof v === "number") {
      if (!Number.isFinite(v)) continue;
      out[k] = v;
      continue;
    }
    if (typeof v === "boolean") {
      out[k] = v;
      continue;
    }
    if (Array.isArray(v)) {
      const cleaned = v
        .map((item) => (typeof item === "string" ? item.trim() : item))
        .filter((item) => item !== undefined && item !== null && item !== "");
      if (cleaned.length > 0) out[k] = cleaned.slice(0, 20);
    }
  }

  // Only emit monetary fields when BOTH are genuinely valid & value > 0
  if (value !== undefined && currency !== undefined) {
    out["value"] = value;
    out["currency"] = currency;
  }

  return out;
}

/**
 * Generates a unique eventID shared by browser Pixel and Server Conversions API
 * so Meta deduplicates every event cleanly without double counting.
 */
export function generateMetaEventId(prefix = "aymo"): string {
  const rand =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID().replace(/-/g, "").slice(0, 16)
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export const META_STANDARD_EVENTS = [
  "PageView",
  "ViewContent",
  "Contact",
  "Lead",
  "Schedule",
  "InitiateCheckout",
  "CompleteRegistration",
  "Search",
] as const;

export const META_CUSTOM_EVENTS = [
  "WhatsAppServiceClick",
  "HighIntentScroll",
  "EngagedTimeOnPage",
  "ServiceFilterClick",
  "PortfolioCaseOpen",
] as const;

export type MetaStandardEvent = (typeof META_STANDARD_EVENTS)[number];
export type MetaCustomEvent = (typeof META_CUSTOM_EVENTS)[number];
export type MetaEventName = MetaStandardEvent | MetaCustomEvent;

/**
 * Generates the official Meta Pixel bootstrap snippet for SSR `<head>` injection
 * so Meta's Event Setup Tool, Pixel Helper, and Ads crawler detect Pixel ID
 * immediately on initial HTML response while keeping internal portals excluded
 * and preventing duplicate init/PageView fires during React hydration.
 */
export function getMetaPixelHeadBootstrapScript(pixelId?: string): string {
  const candidate = (pixelId ?? "").trim();
  const safeId = isValidMetaPixelId(candidate) ? candidate : DEFAULT_META_PIXEL_ID;
  const skipJson = JSON.stringify(INTERNAL_ROUTE_PREFIXES).replace(/</g, "\\u003c");
  return [
    "(function(){",
    "var p=(location.pathname||'').toLowerCase();",
    `var skip=${skipJson};`,
    "for(var i=0;i<skip.length;i++){if(p===skip[i]||p.indexOf(skip[i]+'/')===0)return;}",
    "!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');",
    `var pid='${safeId}';`,
    "var eid='pv_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,10);",
    "window.__aymoMetaInitialized=window.__aymoMetaInitialized||new Set();",
    `if(!window.__aymoMetaInitialized.has(pid)){fbq('init', '${safeId}');window.__aymoMetaInitialized.add(pid);}`,
    "fbq('track', 'PageView', {}, { eventID: eid });",
    "window.__aymoMetaLastPageView={path:location.pathname,ts:Date.now()};",
    "window.__aymoMetaHeadPageView={path:location.pathname,eventId:eid,sentCapi:false};",
    "})();",
  ].join("");
}
