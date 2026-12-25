import { useEffect, useRef } from "react";
import { useRouterState } from "@tanstack/react-router";
import { getActiveMetaPixelId, isInternalTrackingPath } from "@/lib/meta-pixel/config";
import {
  trackMetaContact,
  trackMetaCustom,
  trackMetaPageView,
} from "@/lib/meta-pixel/events";

function ensureMetaPixelLoaded(pixelId: string) {
  if (typeof window === "undefined") return;
  if (!window.fbq) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const n: any = function (...args: unknown[]) {
      if (n.callMethod) n.callMethod(...args);
      else n.queue.push(args);
    };
    if (!window._fbq) window._fbq = n;
    n.push = n;
    n.loaded = true;
    n.version = "2.0";
    n.queue = [];
    window.fbq = n;

    if (!document.querySelector('script[data-aymo-meta-sdk="true"]')) {
      const s = document.createElement("script");
      s.async = true;
      s.src = "https://connect.facebook.net/en_US/fbevents.js";
      s.setAttribute("data-aymo-meta-sdk", "true");
      document.head.appendChild(s);
    }
  }

  if (!window.__aymoMetaInitialized) {
    window.__aymoMetaInitialized = new Set<string>();
  }
  if (!window.__aymoMetaInitialized.has(pixelId)) {
    window.fbq?.("init", pixelId);
    window.__aymoMetaInitialized.add(pixelId);
  }
}

function parseWhatsAppServiceFromHref(href: string): string | undefined {
  try {
    const url = new URL(href);
    const text = url.searchParams.get("text") || "";
    const match = text.match(/\*([^*]{3,80})\*/);
    return match?.[1]?.trim() || undefined;
  } catch {
    return undefined;
  }
}

/**
 * Mounts Meta Pixel (1173663635364748) once on public routes with:
 * - Zero duplicate init/PageView fires
 * - Strict zero-value guard (never fires value: 0)
 * - Automatic internal portal exclusion (/admin, /staff, /clients, /auth)
 * - Delegated WhatsApp / phone / email Contact tracking
 * - High-intent scroll depth (75%+) & 45s engaged-time retargeting events
 */
export function MetaPixel() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const pixelId = getActiveMetaPixelId();
  const scrollFiredFor = useRef<string>("");
  const timeFiredFor = useRef<string>("");

  // Load SDK & dispatch deduplicated PageView (on first load, events.ts reuses the <head>
  // eventID for CAPI without firing a second browser fbq('track', 'PageView')).
  useEffect(() => {
    if (isInternalTrackingPath(pathname)) return;
    ensureMetaPixelLoaded(pixelId);
    trackMetaPageView(pathname);
  }, [pathname, pixelId]);

  // Global delegated Contact tracking for WhatsApp, tel:, and mailto: clicks
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (isInternalTrackingPath(window.location.pathname)) return;
      const target = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!target) return;
      // Allow explicit component-level tracking to opt out of auto-capture to prevent duplicates
      if (target.getAttribute("data-meta-tracked") === "true") return;

      const href = target.getAttribute("href") || "";
      if (/wa\.me\/|api\.whatsapp\.com\/send/i.test(href)) {
        const serviceName = parseWhatsAppServiceFromHref(href);
        trackMetaContact({
          method: "whatsapp",
          source: window.location.pathname,
          serviceName,
        });
      } else if (/^tel:/i.test(href)) {
        trackMetaContact({
          method: "phone",
          source: window.location.pathname,
        });
      } else if (/^mailto:/i.test(href)) {
        trackMetaContact({
          method: "email",
          source: window.location.pathname,
        });
      }
    };

    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  // High-intent retargeting signals: 75% scroll & 45s active engagement on commercial pages
  useEffect(() => {
    if (isInternalTrackingPath(pathname)) return;
    const isHighIntentPage =
      pathname === "/" ||
      pathname === "/services" ||
      pathname.startsWith("/services/") ||
      pathname === "/work" ||
      pathname === "/contact" ||
      pathname === "/pricing" ||
      pathname === "/packages";
    if (!isHighIntentPage) return;

    const onScroll = () => {
      if (scrollFiredFor.current === pathname) return;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 200) return;
      const pct = window.scrollY / docHeight;
      if (pct >= 0.75) {
        scrollFiredFor.current = pathname;
        trackMetaCustom("HighIntentScroll", { page_path: pathname, scroll_depth: 75 });
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    const timer = window.setTimeout(() => {
      if (timeFiredFor.current !== pathname && document.visibilityState === "visible") {
        timeFiredFor.current = pathname;
        trackMetaCustom("EngagedTimeOnPage", { page_path: pathname, seconds: 45 });
      }
    }, 45_000);

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.clearTimeout(timer);
    };
  }, [pathname]);

  return null;
}
