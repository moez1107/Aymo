import { createFileRoute } from "@tanstack/react-router";
import { authorizeAdminBearer } from "@/lib/backup.server";
import { DEFAULT_META_PIXEL_ID, isValidMetaPixelId } from "@/lib/meta-pixel/config";
import {
  extractCleanPixelValue,
  fetchEnabledTrackingPixels,
  VERIFICATION_META_NAMES,
} from "@/lib/pixels-engine";

export interface LivePixelCheckResult {
  provider: string;
  value: string;
  liveInHtml: boolean;
  detail: string;
}

const ALLOWED_LIVE_ORIGINS = new Set([
  "https://www.aymo.digital",
  "https://aymo.digital",
]);

function resolveCheckUrl(request: Request): string {
  const reqUrl = new URL(request.url);
  if (ALLOWED_LIVE_ORIGINS.has(reqUrl.origin)) {
    return `${reqUrl.origin}/`;
  }
  return `${reqUrl.origin}/`;
}

export const Route = createFileRoute("/api/admin-pixels/verify")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const auth = await authorizeAdminBearer(request);
        if (!auth.ok) {
          return Response.json({ ok: false, error: auth.error }, { status: auth.status });
        }

        const checkUrl = resolveCheckUrl(request);
        const rows = await fetchEnabledTrackingPixels();

        let html = "";
        let httpStatus = 0;
        try {
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), 5000);
          try {
            const resp = await fetch(checkUrl, {
              headers: { "user-agent": "AYMO-Pixel-Verifier/1.0", "cache-control": "no-cache" },
              cache: "no-store",
              signal: controller.signal,
            });
            httpStatus = resp.status;
            html = await resp.text();
          } finally {
            clearTimeout(timer);
          }
        } catch (err) {
          return Response.json(
            {
              ok: false,
              checkedUrl: checkUrl,
              error: err instanceof Error ? err.message : "Could not fetch live homepage HTML.",
            },
            { status: 502 },
          );
        }

        const results: Record<string, LivePixelCheckResult> = {};

        for (const row of rows) {
          const provider = row.provider;
          if (provider === "custom") continue;
          const metaName = VERIFICATION_META_NAMES[provider];
          if (metaName) {
            const code = extractCleanPixelValue(provider, row.verification_code ?? row.pixel_id ?? "");
            const found = Boolean(code && html.includes(`name="${metaName}"`) && html.includes(code));
            results[provider] = {
              provider,
              value: code,
              liveInHtml: found,
              detail: found
                ? `<meta name="${metaName}" content="${code}" /> detected in live SSR <head>.`
                : `Not found in live HTML (${httpStatus}). Refresh or redeploy if just saved.`,
            };
            continue;
          }

          const pid = extractCleanPixelValue(provider, row.pixel_id ?? "");
          if (!pid) continue;
          const found = html.includes(pid);
          const extraCheck =
            provider === "google_tag_manager"
              ? html.includes(`ns.html?id=${encodeURIComponent(pid)}`)
                ? " + <noscript> iframe ready"
                : ""
              : provider === "meta_pixel"
                ? html.includes("fbevents.js")
                  ? " + fbevents.js + eventID CAPI ready"
                  : ""
                : "";

          results[provider] = {
            provider,
            value: pid,
            liveInHtml: found,
            detail: found
              ? `Detected live in initial SSR HTML${extraCheck}.`
              : `ID ${pid} not found in live HTML (${httpStatus}).`,
          };
        }

        // Always report the active fallback Meta Pixel if no meta_pixel row is saved in DB yet
        if (!results["meta_pixel"] && isValidMetaPixelId(DEFAULT_META_PIXEL_ID)) {
          const found = html.includes(DEFAULT_META_PIXEL_ID);
          const hasFbevents = html.includes("fbevents.js");
          results["meta_pixel"] = {
            provider: "meta_pixel",
            value: DEFAULT_META_PIXEL_ID,
            liveInHtml: found && hasFbevents,
            detail:
              found && hasFbevents
                ? "Detected live in initial SSR HTML + fbevents.js + eventID CAPI ready (default active ID)."
                : `Default Meta Pixel ${DEFAULT_META_PIXEL_ID} not found in live HTML (${httpStatus}).`,
          };
        }

        return Response.json(
          {
            ok: true,
            checkedUrl: checkUrl,
            httpStatus,
            verifiedAt: new Date().toISOString(),
            results,
          },
          { headers: { "cache-control": "no-store" } },
        );
      },
    },
  },
});
