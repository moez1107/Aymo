import { dbInsert } from "@/lib/rest";
import {
  isPrivateAnalyticsPath,
  normalizeAnalyticsPath,
  resolveTrafficSource,
} from "@/lib/analytics-config";

const SID_KEY = "aymo_sid";
const SRC_KEY = "am_visit_source";

function generateId(): string {
  try {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
  } catch {
    // Fallback below
  }
  return `s_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export function getAnalyticsSessionId(): string {
  if (typeof window === "undefined") return "";
  try {
    let id = window.localStorage.getItem(SID_KEY) ?? "";
    if (!id) {
      id = generateId();
      window.localStorage.setItem(SID_KEY, id);
    }
    return id.slice(0, 64);
  } catch {
    return "";
  }
}

export function getVisitSourceMeta(): Record<string, string> {
  if (typeof window === "undefined") return { source: "direct" };
  try {
    const saved = window.sessionStorage.getItem(SRC_KEY);
    if (saved) {
      const parsed = JSON.parse(saved) as Record<string, string>;
      if (parsed && typeof parsed["source"] === "string") return parsed;
    }
    const info = resolveTrafficSource(
      window.location.search,
      document.referrer || "",
      window.location.hostname,
    );
    window.sessionStorage.setItem(SRC_KEY, JSON.stringify(info));
    return info;
  } catch {
    return { source: "direct" };
  }
}

export function getClientDeviceType(): "mobile" | "tablet" | "desktop" {
  if (typeof window === "undefined") return "desktop";
  const w = window.innerWidth;
  return w < 768 ? "mobile" : w < 1024 ? "tablet" : "desktop";
}

export interface TrackOptions {
  /** Use sendBeacon first so outbound clicks (WhatsApp, tel:, mailto:) never drop. */
  beacon?: boolean;
  /** Override path if reporting a specific target route. */
  path?: string;
}

/**
 * Reliable first-party analytics event tracker.
 * Posts to `/api/analytics/event` (enriched with country/city/browser/OS server-side)
 * with sendBeacon support for outbound mobile clicks and direct REST fallback.
 */
export function track(
  event: string,
  meta: Record<string, unknown> = {},
  options: TrackOptions = {},
): void {
  if (typeof window === "undefined") return;
  const path = normalizeAnalyticsPath(options.path ?? window.location.pathname);
  if (isPrivateAnalyticsPath(path)) return;

  const payload = {
    path,
    event: event.slice(0, 60),
    session_id: getAnalyticsSessionId(),
    referrer: (document.referrer || "").slice(0, 400),
    meta: {
      ...getVisitSourceMeta(),
      device: getClientDeviceType(),
      ...meta,
    },
  };

  const jsonBody = JSON.stringify(payload);

  // Prefer sendBeacon for unload-safe outbound clicks (WhatsApp, tel:, mailto:, form submits)
  if (options.beacon && typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
    try {
      const blob = new Blob([jsonBody], { type: "application/json" });
      if (navigator.sendBeacon("/api/analytics/event", blob)) {
        return;
      }
    } catch {
      // Fall through to fetch
    }
  }

  void fetch("/api/analytics/event", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: jsonBody,
    keepalive: true,
  })
    .then((res) => {
      if (!res.ok) {
        void dbInsert("analytics_events", payload);
      }
    })
    .catch(() => {
      void dbInsert("analytics_events", payload);
    });
}
