/**
 * Unified, safe SSR + Client tracking pixel & webmaster verification engine.
 *
 * Powers all 17 platforms from the `tracking_pixels` table so any value saved in
 * `/admin/pixels` renders immediately in the initial SSR `<head>` and `<body>`
 * HTML (required by Google Search Console, Google Tag Manager, Bing Webmaster,
 * Meta Event Setup Tool, Pinterest Domain Verify, and Yandex).
 */

import { DEFAULT_META_PIXEL_ID, getMetaPixelHeadBootstrapScript, isValidMetaPixelId } from "./meta-pixel/config.ts";

export interface TrackingPixelRecord {
  id: string;
  provider: string;
  pixel_id: string | null;
  verification_code: string | null;
  head_code: string | null;
  body_code: string | null;
  enabled: boolean;
  sort_order?: number;
}

export interface SsrMetaTag {
  name: string;
  content: string;
  provider: string;
}

export interface SsrPixelArtifacts {
  activeMetaPixelId: string;
  metaTags: SsrMetaTag[];
  externalScripts: string[];
  inlineScripts: string[];
  gtmNoscriptIds: string[];
  metaNoscriptIds: string[];
  /** Verified provider keys that are actively emitted in SSR HTML */
  activeProviders: string[];
}

export const VERIFICATION_META_NAMES: Record<string, string> = {
  google_site_verification: "google-site-verification",
  bing_site_verification: "msvalidate.01",
  facebook_domain_verification: "facebook-domain-verification",
  pinterest_site_verification: "p:domain_verify",
  yandex_verification: "yandex-verification",
};

/**
 * Strips illegal characters from IDs/tokens so values can never break out of
 * HTML attributes or inline JS string literals.
 */
export function sanitizePixelToken(raw: string | null | undefined): string {
  return (raw ?? "").trim().replace(/[^a-zA-Z0-9._:-]/g, "");
}

/**
 * Smart paste normalizer: accepts either a bare ID/token OR a full HTML
 * `<meta ...>`, `<script>...</script>`, or tracking URL pasted straight from
 * Google / Meta / Bing / Pinterest / Yandex dashboards, and extracts the clean value.
 */
export function extractCleanPixelValue(provider: string, rawInput: string): string {
  const raw = (rawInput ?? "").trim();
  if (!raw) return "";

  // If the user pasted an HTML <meta ... content="..."> tag, pull content= automatically
  if (/<meta\b/i.test(raw)) {
    const contentMatch = raw.match(/content\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s/>]+))/i);
    const extracted = contentMatch?.[1] ?? contentMatch?.[2] ?? contentMatch?.[3] ?? "";
    if (extracted) return sanitizePixelToken(extracted);
  }

  switch (provider) {
    case "google_tag_manager": {
      const m = raw.match(/GTM-[A-Z0-9]+/i);
      return m ? m[0].toUpperCase() : sanitizePixelToken(raw);
    }
    case "google_analytics": {
      const m = raw.match(/G-[A-Z0-9]+/i);
      return m ? m[0].toUpperCase() : sanitizePixelToken(raw);
    }
    case "google_ads": {
      const m = raw.match(/AW-\d+/i);
      return m ? m[0].toUpperCase() : sanitizePixelToken(raw);
    }
    case "meta_pixel": {
      const initMatch = raw.match(/fbq\s*\(\s*['"]init['"]\s*,\s*['"](\d{10,20})['"]/i);
      if (initMatch?.[1]) return initMatch[1];
      const trMatch = raw.match(/[?&]id=(\d{10,20})/i);
      if (trMatch?.[1]) return trMatch[1];
      const digits = raw.match(/\b(\d{10,20})\b/);
      return digits?.[1] ?? raw.replace(/\D/g, "");
    }
    case "tiktok_pixel": {
      const m = raw.match(/ttq\.load\s*\(\s*['"]([A-Z0-9]{10,30})['"]/i);
      return m?.[1] ?? sanitizePixelToken(raw);
    }
    case "linkedin_insight": {
      const m = raw.match(/_linkedin_partner_id\s*=\s*['"]?(\d{4,15})['"]?/i);
      return (m?.[1] ?? raw.replace(/\D/g, "")) || sanitizePixelToken(raw);
    }
    case "pinterest_tag": {
      const m = raw.match(/pintrk\s*\(\s*['"]load['"]\s*,\s*['"](\d{6,20})['"]/i);
      return (m?.[1] ?? raw.replace(/\D/g, "")) || sanitizePixelToken(raw);
    }
    case "bing_uet": {
      const m = raw.match(/\bti\s*:\s*['"]?(\d{5,20})['"]?/i);
      return (m?.[1] ?? raw.replace(/\D/g, "")) || sanitizePixelToken(raw);
    }
    case "hotjar": {
      const m = raw.match(/hjid\s*:\s*(\d{4,15})/i);
      return (m?.[1] ?? raw.replace(/\D/g, "")) || sanitizePixelToken(raw);
    }
    case "microsoft_clarity": {
      const m = raw.match(/clarity["']\s*,\s*["']script["']\s*,\s*["']([a-zA-Z0-9]+)["']/i);
      return m?.[1] ?? sanitizePixelToken(raw);
    }
    case "snapchat_pixel": {
      const m = raw.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
      return m?.[0] ?? sanitizePixelToken(raw);
    }
    case "x_pixel": {
      const m = raw.match(/twq\s*\(\s*['"]config['"]\s*,\s*['"]([a-zA-Z0-9_-]+)['"]/i);
      return m?.[1] ?? sanitizePixelToken(raw);
    }
    default: {
      // Verification tokens: strip quotes or accidental "google-site-verification=" prefix
      const cleaned = raw.replace(/^[a-z0-9:._-]+\s*=\s*/i, "").replace(/^['"]|['"]$/g, "");
      return sanitizePixelToken(cleaned);
    }
  }
}

/**
 * Validates extracted provider values so malformed IDs are caught right in `/admin/pixels`.
 */
export function validatePixelValue(provider: string, value: string): string | null {
  const clean = value.trim();
  if (!clean) return "Value cannot be empty.";
  switch (provider) {
    case "google_tag_manager":
      return /^GTM-[A-Z0-9]{4,12}$/i.test(clean)
        ? null
        : "GTM ID should look like GTM-XXXXXXX (or paste the full GTM snippet).";
    case "google_analytics":
      return /^G-[A-Z0-9]{6,14}$/i.test(clean)
        ? null
        : "GA4 Measurement ID should look like G-XXXXXXXXXX.";
    case "google_ads":
      return /^AW-\d{6,15}$/i.test(clean)
        ? null
        : "Google Ads Tag ID should look like AW-XXXXXXXXX.";
    case "meta_pixel":
      return isValidMetaPixelId(clean)
        ? null
        : "Meta Pixel ID should be 10–20 digits (e.g. 1173663635364748).";
    case "hotjar":
    case "linkedin_insight":
    case "pinterest_tag":
    case "bing_uet":
      return /^\d{4,20}$/.test(clean) ? null : "Expected a numeric ID.";
    default:
      return clean.length >= 3 && clean.length <= 200
        ? null
        : "Value should be between 3 and 200 characters.";
  }
}

function getSupabaseRestConfig(): { base: string; key: string } {
  const env = typeof process !== "undefined" ? process.env : undefined;
  const metaEnv = (import.meta as { env?: Record<string, string | undefined> }).env;
  const trimQuote = (v: string | undefined) => {
    const t = (v ?? "").trim();
    return (t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))
      ? t.slice(1, -1).trim()
      : t;
  };
  const base = trimQuote(
    metaEnv?.["VITE_SUPABASE_URL"] ??
      env?.["VITE_SUPABASE_URL"] ??
      env?.["SUPABASE_URL"],
  );
  const key = trimQuote(
    metaEnv?.["VITE_SUPABASE_PUBLISHABLE_KEY"] ??
      env?.["VITE_SUPABASE_PUBLISHABLE_KEY"] ??
      env?.["SUPABASE_PUBLISHABLE_KEY"],
  );
  return { base, key };
}

/**
 * Fetches live enabled tracking pixels with `no-store` and a short timeout
 * so changes saved in `/admin/pixels` show up in SSR HTML immediately on the next request.
 */
export async function fetchEnabledTrackingPixels(): Promise<TrackingPixelRecord[]> {
  const { base, key } = getSupabaseRestConfig();
  if (!base || !key) return [];
  try {
    const url =
      `${base}/rest/v1/tracking_pixels` +
      `?select=id,provider,pixel_id,verification_code,head_code,body_code,enabled,sort_order` +
      `&enabled=eq.true&order=sort_order.asc`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    try {
      const res = await fetch(url, {
        headers: { apikey: key, "content-type": "application/json" },
        cache: "no-store",
        signal: controller.signal,
      });
      if (!res.ok) return [];
      const data = await res.json();
      return Array.isArray(data) ? (data as TrackingPixelRecord[]) : [];
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return [];
  }
}

/**
 * Builds deterministic, sanitized SSR `<head>` and `<noscript>` artifacts for
 * every enabled provider in `tracking_pixels` (plus the active Meta Pixel ID).
 */
export function buildSsrPixelArtifacts(
  rows: TrackingPixelRecord[],
  fallbackMetaPixelId: string = DEFAULT_META_PIXEL_ID,
): SsrPixelArtifacts {
  const metaTags: SsrMetaTag[] = [];
  const externalScripts: string[] = [];
  const inlineScripts: string[] = [];
  const gtmNoscriptIds: string[] = [];
  const metaNoscriptIds: string[] = [];
  const activeProviders = new Set<string>();
  const seenExternal = new Set<string>();
  const seenMeta = new Set<string>();

  const pushExternal = (src: string) => {
    if (!seenExternal.has(src)) {
      seenExternal.add(src);
      externalScripts.push(src);
    }
  };

  let gtagInitialized = false;
  const ensureGtagBase = (primaryId: string) => {
    pushExternal(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(primaryId)}`);
    if (!gtagInitialized) {
      gtagInitialized = true;
      inlineScripts.push(
        `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=window.gtag||gtag;gtag('js',new Date());`,
      );
    }
  };

  const metaPixelRows = rows.filter((r) => r.enabled && r.provider === "meta_pixel");
  const primaryDbMetaId = metaPixelRows
    .map((r) => extractCleanPixelValue("meta_pixel", r.pixel_id ?? ""))
    .find((id) => isValidMetaPixelId(id));
  const activeMetaPixelId = primaryDbMetaId || fallbackMetaPixelId;

  // Always emit our coordinated Meta Pixel bootstrap (with eventID + internal portal guard)
  if (isValidMetaPixelId(activeMetaPixelId)) {
    inlineScripts.push(getMetaPixelHeadBootstrapScript(activeMetaPixelId));
    metaNoscriptIds.push(activeMetaPixelId);
    activeProviders.add("meta_pixel");
  }

  for (const row of rows) {
    if (!row.enabled) continue;
    const provider = row.provider;

    // 1. Search engine / domain verification meta tags
    const metaName = VERIFICATION_META_NAMES[provider];
    if (metaName) {
      const code = extractCleanPixelValue(provider, row.verification_code ?? row.pixel_id ?? "");
      if (code && !seenMeta.has(`${metaName}:${code}`)) {
        seenMeta.add(`${metaName}:${code}`);
        metaTags.push({ name: metaName, content: code, provider });
        activeProviders.add(provider);
      }
      continue;
    }

    const pid = extractCleanPixelValue(provider, row.pixel_id ?? "");
    if (!pid && provider !== "custom") continue;

    switch (provider) {
      case "google_tag_manager": {
        if (!/^GTM-[A-Z0-9]{4,12}$/i.test(pid)) break;
        const safeGtm = pid.toUpperCase();
        inlineScripts.push(
          `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer',${JSON.stringify(safeGtm)});`,
        );
        if (!gtmNoscriptIds.includes(safeGtm)) gtmNoscriptIds.push(safeGtm);
        activeProviders.add(provider);
        break;
      }
      case "google_analytics": {
        if (!/^G-[A-Z0-9]{6,14}$/i.test(pid)) break;
        const safeGa = pid.toUpperCase();
        ensureGtagBase(safeGa);
        inlineScripts.push(`window.gtag('config',${JSON.stringify(safeGa)});`);
        activeProviders.add(provider);
        break;
      }
      case "google_ads": {
        if (!/^AW-\d{6,15}$/i.test(pid)) break;
        const safeAw = pid.toUpperCase();
        ensureGtagBase(safeAw);
        inlineScripts.push(`window.gtag('config',${JSON.stringify(safeAw)});`);
        activeProviders.add(provider);
        break;
      }
      case "meta_pixel": {
        // Support any additional secondary Meta Pixel IDs saved in DB without duplicating primary
        if (!isValidMetaPixelId(pid) || pid === activeMetaPixelId) break;
        inlineScripts.push(
          `window.__aymoMetaInitialized=window.__aymoMetaInitialized||new Set();if(typeof window.fbq==='function'&&!window.__aymoMetaInitialized.has(${JSON.stringify(pid)})){window.fbq('init',${JSON.stringify(pid)});window.fbq('track','PageView');window.__aymoMetaInitialized.add(${JSON.stringify(pid)});}`,
        );
        if (!metaNoscriptIds.includes(pid)) metaNoscriptIds.push(pid);
        activeProviders.add(provider);
        break;
      }
      case "tiktok_pixel": {
        inlineScripts.push(
          `!function(w,d,t){w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie"];ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.instance=function(t){for(var e=ttq._i[t]||[],n=0;n<ttq.methods.length;n++)ttq.setAndDefer(e,ttq.methods[n]);return e};ttq.load=function(e,n){var i="https://analytics.tiktok.com/i18n/pixel/events.js";ttq._i=ttq._i||{};ttq._i[e]=[];ttq._i[e]._u=i;ttq._t=ttq._t||{};ttq._t[e]=+new Date;ttq._o=ttq._o||{};ttq._o[e]=n||{};var o=d.createElement("script");o.type="text/javascript";o.async=!0;o.src=i+"?sdkid="+e+"&lib="+t;var a=d.getElementsByTagName("script")[0];a.parentNode.insertBefore(o,a)};ttq.load(${JSON.stringify(pid)});ttq.page();}(window,document,'ttq');`,
        );
        activeProviders.add(provider);
        break;
      }
      case "linkedin_insight": {
        if (!/^\d{4,15}$/.test(pid)) break;
        inlineScripts.push(
          `_linkedin_partner_id=${JSON.stringify(pid)};window._linkedin_data_partner_ids=window._linkedin_data_partner_ids||[];window._linkedin_data_partner_ids.push(_linkedin_partner_id);(function(l){if(!l){window.lintrk=function(a,b){window.lintrk.q.push([a,b])};window.lintrk.q=[]}var s=document.getElementsByTagName("script")[0];var b=document.createElement("script");b.type="text/javascript";b.async=true;b.src="https://snap.licdn.com/li.lms-analytics/insight.min.js";s.parentNode.insertBefore(b,s);})(window.lintrk);`,
        );
        activeProviders.add(provider);
        break;
      }
      case "pinterest_tag": {
        if (!/^\d{6,20}$/.test(pid)) break;
        inlineScripts.push(
          `!function(e){if(!window.pintrk){window.pintrk=function(){window.pintrk.queue.push(Array.prototype.slice.call(arguments))};var n=window.pintrk;n.queue=[],n.version="3.0";var t=document.createElement("script");t.async=!0,t.src=e;var r=document.getElementsByTagName("script")[0];r.parentNode.insertBefore(t,r)}}("https://s.pinimg.com/ct/core.js");pintrk('load',${JSON.stringify(pid)});pintrk('page');`,
        );
        activeProviders.add(provider);
        break;
      }
      case "bing_uet": {
        if (!/^\d{5,20}$/.test(pid)) break;
        inlineScripts.push(
          `(function(w,d,t,r,u){var f,n,i;w[u]=w[u]||[],f=function(){var o={ti:${JSON.stringify(pid)},enableAutoSpaTracking:true};o.q=w[u],w[u]=new UET(o),w[u].push("pageLoad")},n=d.createElement(t),n.src=r,n.async=1,n.onload=n.onreadystatechange=function(){var s=this.readyState;s&&s!=="loaded"&&s!=="complete"||(f(),n.onload=n.onreadystatechange=null)},i=d.getElementsByTagName(t)[0],i.parentNode.insertBefore(n,i)})(window,document,"script","https://bat.bing.com/bat.js","uetq");`,
        );
        activeProviders.add(provider);
        break;
      }
      case "snapchat_pixel": {
        inlineScripts.push(
          `(function(e,t,n){if(e.snaptr)return;var a=e.snaptr=function(){a.handleRequest?a.handleRequest.apply(a,arguments):a.queue.push(arguments)};a.queue=[];var s='script';var r=t.createElement(s);r.async=!0;r.src=n;var u=t.getElementsByTagName(s)[0];u.parentNode.insertBefore(r,u)})(window,document,'https://sc-static.net/scevent.min.js');snaptr('init',${JSON.stringify(pid)});snaptr('track','PAGE_VIEW');`,
        );
        activeProviders.add(provider);
        break;
      }
      case "x_pixel": {
        inlineScripts.push(
          `!function(e,t,n,s,u,a){e.twq||(s=e.twq=function(){s.exe?s.exe.apply(s,arguments):s.queue.push(arguments);},s.version='1.1',s.queue=[],u=t.createElement(n),u.async=!0,u.src='https://static.ads-twitter.com/uwt.js',a=t.getElementsByTagName(n)[0],a.parentNode.insertBefore(u,a))}(window,document,'script');twq('config',${JSON.stringify(pid)});`,
        );
        activeProviders.add(provider);
        break;
      }
      case "microsoft_clarity": {
        inlineScripts.push(
          `(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script",${JSON.stringify(pid)});`,
        );
        activeProviders.add(provider);
        break;
      }
      case "hotjar": {
        if (!/^\d{4,15}$/.test(pid)) break;
        inlineScripts.push(
          `(function(h,o,t,j,a,r){h.hj=h.hj||function(){(h.hj.q=h.hj.q||[]).push(arguments)};h._hjSettings={hjid:${JSON.stringify(Number(pid))},hjsv:6};a=o.getElementsByTagName('head')[0];r=o.createElement('script');r.async=1;r.src=t+h._hjSettings.hjid+j;a.appendChild(r)})(window,document,'https://static.hotjar.com/c/hotjar-','.js?sv=');`,
        );
        activeProviders.add(provider);
        break;
      }
      default:
        break;
    }
  }

  return {
    activeMetaPixelId,
    metaTags,
    externalScripts,
    inlineScripts,
    gtmNoscriptIds,
    metaNoscriptIds,
    activeProviders: Array.from(activeProviders),
  };
}
