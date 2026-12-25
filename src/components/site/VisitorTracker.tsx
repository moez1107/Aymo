import { useEffect, useRef } from "react";
import { useRouterState } from "@tanstack/react-router";
import {
  ANALYTICS_EVENTS,
  HEARTBEAT_INTERVAL_MS,
  classifyLinkClick,
  isPrivateAnalyticsPath,
  normalizeAnalyticsPath,
} from "@/lib/analytics-config";
import { track } from "@/lib/track";

function detectClickPlacement(el: Element): string {
  if (el.closest(".floating-whatsapp")) return "floating_whatsapp";
  if (el.closest(".mobile-action-bar")) return "mobile_action_bar";
  if (el.closest("header")) return "header";
  if (el.closest("footer")) return "footer";
  if (el.closest("[role='dialog']")) return "modal";
  return "page_body";
}

function detectWhatsAppService(href: string): string {
  try {
    const url = new URL(href);
    const text = url.searchParams.get("text") || "";
    const m = text.match(/\*([^*]{2,80})\*/);
    return m?.[1]?.trim() || "";
  } catch {
    return "";
  }
}

/**
 * First-party real-time visitor & conversion intent tracker.
 * Mounted once in `__root.tsx`. Tracks:
 * - Page views & SPA route transitions (+ service_view / blog_read / contact_visit)
 * - Active heartbeat every 20s & on tab refocus for accurate Live Visitors count
 * - Global outbound & CTA clicks (WhatsApp, Booking, Quote, Phone, Email, Social)
 * - High-intent engagement signals (75% scroll & 45s active reading time)
 */
export function VisitorTracker() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const searchStr = useRouterState({ select: (s) => s.location.searchStr });
  const lastTrackedKey = useRef("");
  const scrollFiredFor = useRef("");
  const timeFiredFor = useRef("");

  // 1. Page view + route-specific milestone events
  useEffect(() => {
    const path = normalizeAnalyticsPath(pathname);
    if (isPrivateAnalyticsPath(path)) return;
    const key = `${path}${searchStr || ""}`;
    if (lastTrackedKey.current === key) return;
    lastTrackedKey.current = key;

    const params = new URLSearchParams(searchStr || "");
    const mode = (params.get("mode") || "").toLowerCase();

    // Small defer so document.title updates after route navigation
    const timer = window.setTimeout(() => {
      track(ANALYTICS_EVENTS.PAGE_VIEW, {
        title: (document.title || "").slice(0, 120),
        viewport: `${window.innerWidth}x${window.innerHeight}`,
        ...(mode ? { mode } : {}),
      });

      if (path === "/contact") {
        track(ANALYTICS_EVENTS.CONTACT_VISIT, {
          mode: mode || "contact",
          service: (params.get("service") || "").slice(0, 80),
        });
      } else if (path.startsWith("/services/") && path !== "/services") {
        track(ANALYTICS_EVENTS.SERVICE_VIEW, {
          service: path.replace("/services/", ""),
        });
      } else if (path.startsWith("/blog/") && !path.startsWith("/blog/category/")) {
        track(ANALYTICS_EVENTS.BLOG_READ, {
          slug: path.replace("/blog/", ""),
        });
      }
    }, 120);

    return () => window.clearTimeout(timer);
  }, [pathname, searchStr]);

  // 2. Heartbeat every 20s while tab is visible (+ instant ping when returning to tab on mobile)
  useEffect(() => {
    const sendHeartbeat = () => {
      if (document.visibilityState !== "visible") return;
      const path = normalizeAnalyticsPath(window.location.pathname);
      if (isPrivateAnalyticsPath(path)) return;
      track(ANALYTICS_EVENTS.HEARTBEAT, {
        title: (document.title || "").slice(0, 100),
      });
    };

    const intervalId = window.setInterval(sendHeartbeat, HEARTBEAT_INTERVAL_MS);
    const onVisibility = () => {
      if (document.visibilityState === "visible") sendHeartbeat();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  // 3. Global capture-phase click tracker for WhatsApp, Booking, Quote, Phone, Email, and Social
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const currentPath = normalizeAnalyticsPath(window.location.pathname);
      if (isPrivateAnalyticsPath(currentPath)) return;

      const anchor = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!anchor) return;
      const href = anchor.getAttribute("href") || "";
      const classified = classifyLinkClick(href, window.location.origin);
      if (!classified) return;

      const label = (
        anchor.getAttribute("aria-label") ||
        anchor.textContent ||
        ""
      )
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 80);

      const placement = detectClickPlacement(anchor);
      const service =
        classified.event === ANALYTICS_EVENTS.WHATSAPP_CLICK ? detectWhatsAppService(href) : "";

      track(
        classified.event,
        {
          placement,
          ...(label ? { label } : {}),
          ...(classified.target ? { target: classified.target } : {}),
          ...(classified.mode ? { mode: classified.mode } : {}),
          ...(service ? { service } : {}),
        },
        { beacon: true },
      );
    };

    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  // 4. High-intent engagement signals (75% scroll & 45s active reading)
  useEffect(() => {
    const path = normalizeAnalyticsPath(pathname);
    if (isPrivateAnalyticsPath(path)) return;

    const onScroll = () => {
      if (scrollFiredFor.current === path) return;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 240) return;
      if (window.scrollY / docHeight >= 0.75) {
        scrollFiredFor.current = path;
        track(ANALYTICS_EVENTS.SCROLL_75, { page: path });
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    const timer = window.setTimeout(() => {
      if (timeFiredFor.current !== path && document.visibilityState === "visible") {
        timeFiredFor.current = path;
        track(ANALYTICS_EVENTS.ENGAGED_45S, { page: path, seconds: 45 });
      }
    }, 45_000);

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.clearTimeout(timer);
    };
  }, [pathname]);

  return null;
}
