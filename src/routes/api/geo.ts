import { createFileRoute } from "@tanstack/react-router";
import { resolveVisitorGeo, syncStateFromSupabaseIfConfigured } from "@/lib/pricing-store.server";

export const Route = createFileRoute("/api/geo")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const url = new URL(request.url);
          const testCountry = url.searchParams.get("geo_test");
          const state = await syncStateFromSupabaseIfConfigured();
          const geo = await resolveVisitorGeo(request, state, {
            testCountry,
            trackVisit: !testCountry,
          });
          // Never return raw IP address; return country code & currency only.
          return Response.json(geo, {
            status: 200,
            headers: {
              "Cache-Control": "private, no-store",
              Vary: "x-vercel-ip-country, cf-ipcountry, x-country-code",
            },
          });
        } catch (err) {
          console.error("[api/geo] resolution error", err);
          return Response.json(
            {
              countryCode: "UNKNOWN",
              countryName: "Unverified Location",
              currency: "USDT",
              isPakistan: false,
              verified: false,
              fallbackUsed: true,
              source: "fallback",
              notice:
                "Your location could not be verified automatically right now. Displaying international USDT pricing as the safe fallback.",
            },
            { status: 200, headers: { "Cache-Control": "no-store" } },
          );
        }
      },
    },
  },
});
