import { createFileRoute } from "@tanstack/react-router";
import { resolveVisitorGeo, syncStateFromSupabaseIfConfigured } from "@/lib/pricing-store.server";
import { toPublicPricingResponse } from "@/lib/pricing-types";

export const Route = createFileRoute("/api/pricing")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const url = new URL(request.url);
          const testCountry = url.searchParams.get("geo_test");
          const state = await syncStateFromSupabaseIfConfigured();
          const geo = await resolveVisitorGeo(request, state, {
            testCountry,
            trackVisit: false,
          });
          const payload = toPublicPricingResponse(state, geo);
          return Response.json(payload, {
            status: 200,
            headers: {
              "Cache-Control": "private, no-store",
              Vary: "x-vercel-ip-country, cf-ipcountry, x-country-code",
            },
          });
        } catch (err) {
          console.error("[api/pricing] failed", err);
          return Response.json({ error: "Unable to load pricing catalog" }, { status: 500 });
        }
      },
    },
  },
});
