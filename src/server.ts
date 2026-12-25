import "reflect-metadata";
import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    // Guarantee Reflect.getMetadata is defined before SSR chunks import @peculiar/x509 + tsyringe.
    serverEntryPromise = import("reflect-metadata")
      .then(() => import("@tanstack/react-start/server-entry"))
      .then((m) => (m.default ?? m) as ServerEntry);
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

const PRIVATE_ROBOTS_PREFIXES = [
  "/admin",
  "/clients",
  "/staff",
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

function applySecurityAndRobotsHeaders(request: Request, response: Response): Response {
  const headers = new Headers(response.headers);
  if (!headers.has("X-Content-Type-Options")) {
    headers.set("X-Content-Type-Options", "nosniff");
  }
  if (!headers.has("Referrer-Policy")) {
    headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  }
  if (!headers.has("Permissions-Policy")) {
    headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  }
  if (!headers.has("X-DNS-Prefetch-Control")) {
    headers.set("X-DNS-Prefetch-Control", "on");
  }
  if (!headers.has("Cross-Origin-Opener-Policy")) {
    headers.set("Cross-Origin-Opener-Policy", "same-origin-allow-popups");
  }
  if (!headers.has("Content-Security-Policy")) {
    const contentType = headers.get("content-type") ?? "";
    if (!contentType || contentType.includes("text/html")) {
      headers.set(
        "Content-Security-Policy",
        [
          "default-src 'self'",
          "base-uri 'self'",
          "object-src 'none'",
          "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com https://www.google-analytics.com https://connect.facebook.net https://*.facebook.net https://*.facebook.com https://analytics.tiktok.com https://snap.licdn.com https://s.pinimg.com https://bat.bing.com https://sc-static.net https://static.ads-twitter.com https://www.clarity.ms https://static.hotjar.com https://cdn.jsdelivr.net",
          "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://*.fbcdn.net https://*.facebook.com",
          "font-src 'self' https://fonts.gstatic.com https://*.fbcdn.net data:",
          "img-src 'self' data: blob: https:",
          "media-src 'self' blob: https:",
          "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://www.googletagmanager.com https://www.google-analytics.com https://region1.google-analytics.com https://*.facebook.com https://*.facebook.net https://graph.facebook.com https://*.fbcdn.net https://analytics.tiktok.com https://px.ads.linkedin.com https://ct.pinterest.com https://bat.bing.com https://tr.snapchat.com https://analytics.twitter.com https://*.clarity.ms https://*.hotjar.com https://*.hotjar.io wss://*.hotjar.com https://accounts.google.com https://www.googleapis.com",
          "frame-src 'self' https://www.googletagmanager.com https://accounts.google.com https://www.youtube.com https://www.loom.com https://*.facebook.com https://*.facebook.net",
          "upgrade-insecure-requests",
        ].join("; "),
      );
    }
  }

  try {
    const url = new URL(request.url);
    const proto = request.headers.get("x-forwarded-proto") || url.protocol.replace(":", "");
    if (proto === "https" && !headers.has("Strict-Transport-Security")) {
      headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
    }
    const pathname = url.pathname;
    if (
      PRIVATE_ROBOTS_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)) &&
      !headers.has("X-Robots-Tag")
    ) {
      headers.set("X-Robots-Tag", "noindex, nofollow");
    }
  } catch {
    // Ignore malformed request URLs
  }

  const isNullBodyStatus =
    response.status === 204 || response.status === 205 || response.status === 304;
  return new Response(isNullBodyStatus ? null : response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    try {
      const handler = await getServerEntry();
      const rawResponse = await handler.fetch(request, env, ctx);
      const response = await normalizeCatastrophicSsrResponse(rawResponse);
      return applySecurityAndRobotsHeaders(request, response);
    } catch (error) {
      console.error(error);
      return applySecurityAndRobotsHeaders(
        request,
        new Response(renderErrorPage(), {
          status: 500,
          headers: { "content-type": "text/html; charset=utf-8" },
        }),
      );
    }
  },
};
