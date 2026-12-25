import { useEffect, useRef } from "react";
import { useRouterState } from "@tanstack/react-router";
import { dbSelect } from "@/lib/rest";
import { isInternalTrackingPath } from "@/lib/meta-pixel/config";

export type PixelRow = {
  id: string;
  provider: string;
  pixel_id: string | null;
  verification_code: string | null;
  head_code: string | null;
  body_code: string | null;
  enabled: boolean;
};

const MARK = "data-am-pixel";

function addScript(id: string, opts: { src?: string; code?: string; async?: boolean }) {
  if (document.querySelector(`script[${MARK}="${id}"]`)) return;
  const s = document.createElement("script");
  s.setAttribute(MARK, id);
  if (opts.src) {
    s.src = opts.src;
    s.async = opts.async ?? true;
  }
  if (opts.code) s.text = opts.code;
  document.head.appendChild(s);
}

function addMeta(id: string, name: string, content: string) {
  if (document.querySelector(`meta[${MARK}="${id}"]`)) return;
  const m = document.createElement("meta");
  m.setAttribute(MARK, id);
  m.name = name;
  m.content = content;
  document.head.appendChild(m);
}

function sanitizePixelElement(el: Element) {
  for (const attr of Array.from(el.attributes)) {
    const name = attr.name.toLowerCase();
    const val = attr.value.trim().toLowerCase();
    if (name.startsWith("on")) {
      el.removeAttribute(attr.name);
    } else if (
      (name === "href" || name === "src" || name === "action" || name === "formaction") &&
      (val.startsWith("javascript:") || val.startsWith("vbscript:") || val.startsWith("data:text/html"))
    ) {
      el.removeAttribute(attr.name);
    }
  }
  for (const child of Array.from(el.children)) {
    sanitizePixelElement(child);
  }
}

function addRawHtml(id: string, html: string, target: "head" | "body") {
  if (document.querySelector(`[${MARK}="${id}"]`)) return;
  const wrapper = document.createElement("div");
  wrapper.innerHTML = html;
  const root = target === "head" ? document.head : document.body;
  Array.from(wrapper.childNodes).forEach((node) => {
    if (node.nodeName === "SCRIPT") {
      const old = node as HTMLScriptElement;
      const src = (old.getAttribute("src") ?? "").trim().toLowerCase();
      if (src.startsWith("javascript:") || src.startsWith("data:")) return;
      const s = document.createElement("script");
      Array.from(old.attributes).forEach((a) => {
        if (!a.name.toLowerCase().startsWith("on")) {
          s.setAttribute(a.name, a.value);
        }
      });
      s.text = old.text;
      s.setAttribute(MARK, id);
      root.appendChild(s);
    } else {
      if (node instanceof Element) {
        sanitizePixelElement(node);
        node.setAttribute(MARK, id);
      }
      root.appendChild(node);
    }
  });
}

function safePixelId(raw: string | null | undefined): string {
  return (raw ?? "").trim().replace(/[^a-zA-Z0-9._:-]/g, "");
}

/* eslint-disable @typescript-eslint/no-explicit-any */
function installPixel(p: PixelRow) {
  const pid = safePixelId(p.pixel_id);
  const vcode = (p.verification_code ?? p.pixel_id ?? "").trim();
  const key = p.id;

  switch (p.provider) {
    case "google_analytics": {
      if (!pid) break;
      addScript(`${key}-src`, { src: `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(pid)}` });
      addScript(`${key}-init`, {
        code: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=window.gtag||gtag;gtag('js',new Date());gtag('config',${JSON.stringify(pid)});`,
      });
      break;
    }
    case "google_tag_manager": {
      if (!pid) break;
      addScript(`${key}-gtm`, {
        code: `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer',${JSON.stringify(pid)});`,
      });
      break;
    }
    case "google_ads": {
      if (!pid) break;
      addScript(`${key}-src`, { src: `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(pid)}` });
      addScript(`${key}-init`, {
        code: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=window.gtag||gtag;gtag('js',new Date());gtag('config',${JSON.stringify(pid)});`,
      });
      break;
    }
    case "meta_pixel": {
      if (!pid) break;
      if (typeof window !== "undefined" && (window as any).__aymoMetaInitialized?.has?.(pid)) break;
      addScript(`${key}-fb`, {
        code: `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');window.__aymoMetaInitialized=window.__aymoMetaInitialized||new Set();if(!window.__aymoMetaInitialized.has(${JSON.stringify(pid)})){fbq('init',${JSON.stringify(pid)});window.__aymoMetaInitialized.add(${JSON.stringify(pid)});}`,
      });
      break;
    }
    case "tiktok_pixel": {
      if (!pid) break;
      addScript(`${key}-tt`, {
        code: `!function(w,d,t){w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie"];ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.instance=function(t){for(var e=ttq._i[t]||[],n=0;n<ttq.methods.length;n++)ttq.setAndDefer(e,ttq.methods[n]);return e};ttq.load=function(e,n){var i="https://analytics.tiktok.com/i18n/pixel/events.js";ttq._i=ttq._i||{};ttq._i[e]=[];ttq._i[e]._u=i;ttq._t=ttq._t||{};ttq._t[e]=+new Date;ttq._o=ttq._o||{};ttq._o[e]=n||{};var o=d.createElement("script");o.type="text/javascript";o.async=!0;o.src=i+"?sdkid="+e+"&lib="+t;var a=d.getElementsByTagName("script")[0];a.parentNode.insertBefore(o,a)};ttq.load(${JSON.stringify(pid)});ttq.page();}(window,document,'ttq');`,
      });
      break;
    }
    case "linkedin_insight": {
      if (!pid) break;
      addScript(`${key}-li`, {
        code: `_linkedin_partner_id=${JSON.stringify(pid)};window._linkedin_data_partner_ids=window._linkedin_data_partner_ids||[];window._linkedin_data_partner_ids.push(_linkedin_partner_id);(function(l){if(!l){window.lintrk=function(a,b){window.lintrk.q.push([a,b])};window.lintrk.q=[]}var s=document.getElementsByTagName("script")[0];var b=document.createElement("script");b.type="text/javascript";b.async=true;b.src="https://snap.licdn.com/li.lms-analytics/insight.min.js";s.parentNode.insertBefore(b,s);})(window.lintrk);`,
      });
      break;
    }
    case "pinterest_tag": {
      if (!pid) break;
      addScript(`${key}-pin`, {
        code: `!function(e){if(!window.pintrk){window.pintrk=function(){window.pintrk.queue.push(Array.prototype.slice.call(arguments))};var n=window.pintrk;n.queue=[],n.version="3.0";var t=document.createElement("script");t.async=!0,t.src=e;var r=document.getElementsByTagName("script")[0];r.parentNode.insertBefore(t,r)}}("https://s.pinimg.com/ct/core.js");pintrk('load',${JSON.stringify(pid)});pintrk('page');`,
      });
      break;
    }
    case "bing_uet": {
      if (!pid) break;
      addScript(`${key}-uet`, {
        code: `(function(w,d,t,r,u){var f,n,i;w[u]=w[u]||[],f=function(){var o={ti:${JSON.stringify(pid)},enableAutoSpaTracking:true};o.q=w[u],w[u]=new UET(o),w[u].push("pageLoad")},n=d.createElement(t),n.src=r,n.async=1,n.onload=n.onreadystatechange=function(){var s=this.readyState;s&&s!=="loaded"&&s!=="complete"||(f(),n.onload=n.onreadystatechange=null)},i=d.getElementsByTagName(t)[0],i.parentNode.insertBefore(n,i)})(window,document,"script","//bat.bing.com/bat.js","uetq");`,
      });
      break;
    }
    case "snapchat_pixel": {
      if (!pid) break;
      addScript(`${key}-snap`, {
        code: `(function(e,t,n){if(e.snaptr)return;var a=e.snaptr=function(){a.handleRequest?a.handleRequest.apply(a,arguments):a.queue.push(arguments)};a.queue=[];var s='script';var r=t.createElement(s);r.async=!0;r.src=n;var u=t.getElementsByTagName(s)[0];u.parentNode.insertBefore(r,u)})(window,document,'https://sc-static.net/scevent.min.js');snaptr('init',${JSON.stringify(pid)});snaptr('track','PAGE_VIEW');`,
      });
      break;
    }
    case "x_pixel": {
      if (!pid) break;
      addScript(`${key}-x`, {
        code: `!function(e,t,n,s,u,a){e.twq||(s=e.twq=function(){s.exe?s.exe.apply(s,arguments):s.queue.push(arguments);},s.version='1.1',s.queue=[],u=t.createElement(n),u.async=!0,u.src='https://static.ads-twitter.com/uwt.js',a=t.getElementsByTagName(n)[0],a.parentNode.insertBefore(u,a))}(window,document,'script');twq('config',${JSON.stringify(pid)});`,
      });
      break;
    }
    case "microsoft_clarity": {
      if (!pid) break;
      addScript(`${key}-clarity`, {
        code: `(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script",${JSON.stringify(pid)});`,
      });
      break;
    }
    case "hotjar": {
      if (!pid) break;
      addScript(`${key}-hj`, {
        code: `(function(h,o,t,j,a,r){h.hj=h.hj||function(){(h.hj.q=h.hj.q||[]).push(arguments)};h._hjSettings={hjid:${JSON.stringify(pid)},hjsv:6};a=o.getElementsByTagName('head')[0];r=o.createElement('script');r.async=1;r.src=t+h._hjSettings.hjid+j;a.appendChild(r)})(window,document,'https://static.hotjar.com/c/hotjar-','.js?sv=');`,
      });
      break;
    }
    case "google_site_verification":
      if (vcode) addMeta(`${key}-gsv`, "google-site-verification", vcode);
      break;
    case "bing_site_verification":
      if (vcode) addMeta(`${key}-bsv`, "msvalidate.01", vcode);
      break;
    case "pinterest_site_verification":
      if (vcode) addMeta(`${key}-psv`, "p:domain_verify", vcode);
      break;
    case "facebook_domain_verification":
      if (vcode) addMeta(`${key}-fdv`, "facebook-domain-verification", vcode);
      break;
    case "yandex_verification":
      if (vcode) addMeta(`${key}-yv`, "yandex-verification", vcode);
      break;
    default:
      break;
  }

  if (p.head_code) addRawHtml(`${key}-head`, p.head_code, "head");
  if (p.body_code) addRawHtml(`${key}-body`, p.body_code, "body");
}

function trackPageView(pixels: PixelRow[], path: string) {
  const w = window as any;
  pixels.forEach((p) => {
    const pid = safePixelId(p.pixel_id);
    if ((p.provider === "google_analytics" || p.provider === "google_ads") && pid && typeof w.gtag === "function") {
      w.gtag("event", "page_view", { page_path: path });
    }
    if (p.provider === "meta_pixel" && typeof w.fbq === "function") {
      // MetaPixel.tsx already dispatches deduplicated PageView for the primary pixel ID.
      if (!w.__aymoMetaInitialized?.has?.(pid)) {
        w.fbq("track", "PageView");
      }
    }
    if (p.provider === "tiktok_pixel" && w.ttq?.page) w.ttq.page();
    if (p.provider === "pinterest_tag" && typeof w.pintrk === "function") w.pintrk("page");
    if (p.provider === "snapchat_pixel" && typeof w.snaptr === "function") w.snaptr("track", "PAGE_VIEW");
    if (p.provider === "x_pixel" && typeof w.twq === "function") w.twq("track", "PageView");
  });
}

export function TrackingPixels() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const pixels = useRef<PixelRow[]>([]);
  const ready = useRef(false);
  const fetchedOnce = useRef(false);
  const firstPath = useRef(pathname);

  useEffect(() => {
    if (fetchedOnce.current || isInternalTrackingPath(pathname)) return;
    fetchedOnce.current = true;
    let cancelled = false;
    (async () => {
      const data = await dbSelect<PixelRow>("tracking_pixels", {
        select: "id, provider, pixel_id, verification_code, head_code, body_code, enabled",
        eq: { enabled: true },
        order: { column: "sort_order", ascending: true },
      });
      if (cancelled || !data.length) return;
      pixels.current = data as PixelRow[];

      // Verification meta tags & standard platform scripts are now rendered in SSR <head>.
      // Only mount sanitized custom head/body HTML snippets and any platform tag that isn't
      // already present in the document head (e.g. during SPA transitions from /admin -> /).
      pixels.current.forEach((p) => {
        if (p.provider === "custom") {
          if (p.head_code) addRawHtml(`${p.id}-head`, p.head_code, "head");
          if (p.body_code) addRawHtml(`${p.id}-body`, p.body_code, "body");
          return;
        }
        const alreadyInSsr = Boolean(
          document.querySelector(`[data-aymo-pixel="${p.provider}"]`) ||
            (p.provider === "google_tag_manager" && document.querySelector('script[src*="gtm.js"]')) ||
            ((p.provider === "google_analytics" || p.provider === "google_ads") &&
              document.querySelector('script[src*="googletagmanager.com/gtag/js"]')) ||
            (p.provider === "meta_pixel" && (window as any).__aymoMetaInitialized?.has?.(safePixelId(p.pixel_id))) ||
            (p.provider === "tiktok_pixel" && (window as any).ttq) ||
            (p.provider === "linkedin_insight" && (window as any)._linkedin_partner_id) ||
            (p.provider === "pinterest_tag" && (window as any).pintrk) ||
            (p.provider === "bing_uet" && (window as any).uetq) ||
            (p.provider === "snapchat_pixel" && (window as any).snaptr) ||
            (p.provider === "x_pixel" && (window as any).twq) ||
            (p.provider === "microsoft_clarity" && (window as any).clarity) ||
            (p.provider === "hotjar" && (window as any).hj),
        );
        if (!alreadyInSsr) {
          installPixel(p);
        }
      });
      ready.current = true;
    })();
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  useEffect(() => {
    if (!ready.current || pathname === firstPath.current || isInternalTrackingPath(pathname)) return;
    trackPageView(pixels.current, pathname);
  }, [pathname]);

  return null;
}
