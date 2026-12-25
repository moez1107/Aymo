import {
  cleanMetaPayload,
  generateMetaEventId,
  isInternalTrackingPath,
  type MetaCustomEvent,
  type MetaStandardEvent,
} from "./config";

declare global {
  interface Window {
    fbq?: ((...args: unknown[]) => void) & {
      callMethod?: (...args: unknown[]) => void;
      queue?: unknown[];
      push?: (...args: unknown[]) => void;
      loaded?: boolean;
      version?: string;
    };
    _fbq?: Window["fbq"];
    __aymoMetaInitialized?: Set<string>;
    __aymoMetaLastPageView?: { path: string; ts: number };
    __aymoMetaHeadPageView?: { path: string; eventId: string; sentCapi: boolean };
  }
}

export interface MetaUserDataInput {
  email?: string | undefined;
  phone?: string | undefined;
  name?: string | undefined;
}

function readCookie(name: string): string | undefined {
  if (typeof document === "undefined") return undefined;
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = document.cookie.match(new RegExp(`(?:^|; )${escaped}=([^;]*)`));
  return match?.[1] ? decodeURIComponent(match[1]) : undefined;
}

function getFbc(): string | undefined {
  const existing = readCookie("_fbc");
  if (existing) return existing;
  if (typeof window === "undefined") return undefined;
  const fbclid = new URLSearchParams(window.location.search).get("fbclid")?.trim();
  if (!fbclid) return undefined;
  return `fb.1.${Date.now()}.${fbclid}`;
}

function sendCapiEvent(params: {
  eventName: MetaStandardEvent | MetaCustomEvent;
  eventId: string;
  customData: Record<string, unknown>;
  userData?: MetaUserDataInput | undefined;
}): void {
  if (typeof window === "undefined") return;
  if (isInternalTrackingPath(window.location.pathname)) return;
  const body = JSON.stringify({
    eventName: params.eventName,
    eventId: params.eventId,
    eventSourceUrl: window.location.href,
    fbp: readCookie("_fbp"),
    fbc: getFbc(),
    customData: params.customData,
    userData: params.userData,
  });

  try {
    if (navigator.sendBeacon) {
      const blob = new Blob([body], { type: "application/json" });
      if (navigator.sendBeacon("/api/meta/event", blob)) return;
    }
    void fetch("/api/meta/event", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Analytics must never interrupt user flows
  }
}

function emitBrowserEvent(
  method: "track" | "trackCustom",
  eventName: MetaStandardEvent | MetaCustomEvent,
  rawData: Record<string, unknown>,
  options?: { sendServer?: boolean; userData?: MetaUserDataInput | undefined; eventId?: string },
): string | null {
  if (typeof window === "undefined") return null;
  if (isInternalTrackingPath(window.location.pathname)) return null;

  const eventId = options?.eventId || generateMetaEventId(eventName.toLowerCase());
  const customData = cleanMetaPayload(rawData);

  if (typeof window.fbq === "function") {
    try {
      window.fbq(method, eventName, customData, { eventID: eventId });
    } catch {
      // Never throw on blocked trackers / ad blockers
    }
  }

  if (options?.sendServer) {
    sendCapiEvent({
      eventName,
      eventId,
      customData,
      userData: options.userData,
    });
  }

  return eventId;
}

/** Deduplicated PageView — ignores internal portals, coordinates with SSR head snippet, and deduplicates double renders. */
export function trackMetaPageView(path?: string): void {
  if (typeof window === "undefined") return;
  const currentPath = path || `${window.location.pathname}${window.location.search}`;
  if (isInternalTrackingPath(window.location.pathname)) return;

  // If the SSR <head> bootstrap already fired the initial browser PageView for this exact path,
  // skip the second fbq('track', 'PageView') call and forward that same eventId to CAPI once.
  const headPv = window.__aymoMetaHeadPageView;
  if (headPv && headPv.path === window.location.pathname && !headPv.sentCapi) {
    headPv.sentCapi = true;
    window.__aymoMetaLastPageView = { path: currentPath, ts: Date.now() };
    sendCapiEvent({
      eventName: "PageView",
      eventId: headPv.eventId,
      customData: { content_name: document.title || "AYMO DIGITAL" },
    });
    return;
  }

  const now = Date.now();
  const prev = window.__aymoMetaLastPageView;
  if (prev && prev.path === currentPath && now - prev.ts < 1500) {
    return;
  }
  window.__aymoMetaLastPageView = { path: currentPath, ts: now };

  const eventId = generateMetaEventId("pv");
  if (typeof window.fbq === "function") {
    try {
      window.fbq("track", "PageView", {}, { eventID: eventId });
    } catch {
      // ignore blocked pixel
    }
  }
  sendCapiEvent({
    eventName: "PageView",
    eventId,
    customData: { content_name: document.title || "AYMO DIGITAL" },
  });
}

export function trackMetaViewContent(params: {
  contentName: string;
  contentId?: string;
  contentCategory?: string;
  contentType?: "product" | "service" | "article" | "case_study";
  value?: number;
  currency?: string;
}): void {
  emitBrowserEvent(
    "track",
    "ViewContent",
    {
      content_name: params.contentName,
      content_ids: params.contentId ? [params.contentId] : undefined,
      content_category: params.contentCategory,
      content_type: params.contentType ?? "service",
      value: params.value,
      currency: params.currency,
    },
    { sendServer: true },
  );
}

export function trackMetaContact(params: {
  method: "whatsapp" | "phone" | "email";
  source: string;
  serviceName?: string | undefined;
  serviceSlug?: string | undefined;
  tierName?: string | undefined;
}): void {
  const eventId = generateMetaEventId("contact");
  const payload = {
    content_name: params.serviceName || `Contact via ${params.method}`,
    content_ids: params.serviceSlug ? [params.serviceSlug] : undefined,
    content_category: params.tierName || params.source,
    contact_method: params.method,
    source: params.source,
  };
  emitBrowserEvent("track", "Contact", payload, { sendServer: true, eventId });

  if (params.method === "whatsapp" && (params.serviceSlug || params.serviceName)) {
    emitBrowserEvent(
      "trackCustom",
      "WhatsAppServiceClick",
      {
        service_slug: params.serviceSlug,
        service_name: params.serviceName,
        tier_name: params.tierName,
        source: params.source,
      },
      { sendServer: true },
    );
  }
}

export function trackMetaLead(params: {
  leadSource: string;
  serviceName?: string | undefined;
  serviceSlug?: string | undefined;
  value?: number;
  currency?: string;
  userData?: MetaUserDataInput;
}): void {
  emitBrowserEvent(
    "track",
    "Lead",
    {
      content_name: params.serviceName || params.leadSource,
      content_ids: params.serviceSlug ? [params.serviceSlug] : undefined,
      content_category: params.leadSource,
      value: params.value,
      currency: params.currency,
    },
    { sendServer: true, userData: params.userData },
  );
}

export function trackMetaSchedule(params: {
  source: string;
  serviceName?: string | undefined;
  serviceSlug?: string | undefined;
  userData?: MetaUserDataInput;
}): void {
  emitBrowserEvent(
    "track",
    "Schedule",
    {
      content_name: params.serviceName || "Consultation Call",
      content_ids: params.serviceSlug ? [params.serviceSlug] : undefined,
      content_category: params.source,
    },
    { sendServer: true, userData: params.userData },
  );
}

export function trackMetaInitiateCheckout(params: {
  contentName: string;
  contentId?: string;
  tierName?: string;
  value?: number;
  currency?: string;
}): void {
  emitBrowserEvent(
    "track",
    "InitiateCheckout",
    {
      content_name: params.contentName,
      content_ids: params.contentId ? [params.contentId] : undefined,
      content_category: params.tierName || "Custom Quote",
      content_type: "service",
      value: params.value,
      currency: params.currency,
    },
    { sendServer: true },
  );
}

export function trackMetaCompleteRegistration(params: {
  source: string;
  userData?: MetaUserDataInput;
}): void {
  emitBrowserEvent(
    "track",
    "CompleteRegistration",
    {
      content_name: params.source,
      status: true,
    },
    { sendServer: true, userData: params.userData },
  );
}

export function trackMetaSearch(params: {
  searchQuery: string;
  category?: string;
}): void {
  if (!params.searchQuery.trim() && !params.category) return;
  emitBrowserEvent("track", "Search", {
    search_string: params.searchQuery.trim(),
    content_category: params.category,
  });
}

export function trackMetaCustom(
  eventName: MetaCustomEvent,
  params: Record<string, unknown>,
  options?: { sendServer?: boolean },
): void {
  emitBrowserEvent("trackCustom", eventName, params, {
    sendServer: Boolean(options?.sendServer),
  });
}
