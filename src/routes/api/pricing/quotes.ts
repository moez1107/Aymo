import crypto from "node:crypto";
import { createFileRoute } from "@tanstack/react-router";
import {
  isSupabaseServerConfigured,
  loadPricingState,
  resolveVisitorGeo,
  savePricingState,
} from "@/lib/pricing-store.server";
import { roundMoney, type CustomQuoteRequest } from "@/lib/pricing-types";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RATE_WINDOW_MS = 60_000;
const RATE_MAX = 8;
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function rateLimitKey(request: Request): string {
  const raw = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  return crypto.createHash("sha256").update(raw).digest("hex").slice(0, 12);
}

function checkRate(key: string): boolean {
  const now = Date.now();
  const b = rateBuckets.get(key);
  if (!b || now > b.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (b.count >= RATE_MAX) return false;
  b.count += 1;
  return true;
}

export const Route = createFileRoute("/api/pricing/quotes")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          if (!checkRate(rateLimitKey(request))) {
            return Response.json(
              { ok: false, error: "Too many quote requests. Please wait a minute and try again." },
              { status: 429 },
            );
          }

          const raw = await request.text();
          if (raw.length > 25_000) {
            return Response.json({ ok: false, error: "Payload too large" }, { status: 413 });
          }

          let body: Record<string, unknown>;
          try {
            body = JSON.parse(raw) as Record<string, unknown>;
          } catch {
            return Response.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
          }

          const name = String(body["name"] ?? "").trim().slice(0, 120);
          const email = String(body["email"] ?? "").trim().toLowerCase().slice(0, 180);
          const phone = String(body["phone"] ?? "").trim().slice(0, 40);
          const company = String(body["company"] ?? "").trim().slice(0, 140);
          const serviceSlug = String(body["serviceSlug"] ?? "").trim().slice(0, 80);
          const packageId = String(body["packageId"] ?? "").trim().slice(0, 80);
          const selectedAddonIds = Array.isArray(body["selectedAddonIds"])
            ? body["selectedAddonIds"].map(String).slice(0, 20)
            : [];
          const budgetRange = String(body["budgetRange"] ?? "").trim().slice(0, 100);
          const timeline = String(body["timeline"] ?? "").trim().slice(0, 100);
          const projectDetails = String(body["projectDetails"] ?? "").trim().slice(0, 4000);
          const testCountry = typeof body["testCountry"] === "string" ? body["testCountry"] : null;

          if (!name || name.length < 2) {
            return Response.json({ ok: false, error: "Please enter your full name." }, { status: 400 });
          }
          if (!EMAIL_RE.test(email)) {
            return Response.json({ ok: false, error: "Please enter a valid email address." }, { status: 400 });
          }
          if (!serviceSlug && !packageId && projectDetails.length < 10) {
            return Response.json(
              { ok: false, error: "Please select a service/package or describe your project." },
              { status: 400 },
            );
          }

          const state = loadPricingState();
          // Always determine currency server-side from IP geolocation.
          const geo = await resolveVisitorGeo(request, state, { testCountry, trackVisit: false });
          const currency = geo.currency;

          // Compute server-verified estimate from DB catalog (never trust client-submitted prices).
          let subtotal = 0;
          if (packageId) {
            const pkg = state.packages.find((p) => p.id === packageId && p.isActive);
            if (pkg && !pkg.isCustomQuote) {
              subtotal += currency === "PKR" ? pkg.pkrPrice : pkg.usdtPrice;
            }
          } else if (serviceSlug) {
            const svc = state.services.find((s) => s.slug === serviceSlug && s.isActive);
            if (svc) {
              const firstTier = state.tiers
                .filter((t) => t.serviceId === svc.id && t.isActive && !t.isCustomQuote)
                .sort((a, b) => a.sortOrder - b.sortOrder)[0];
              if (firstTier) {
                subtotal += currency === "PKR" ? firstTier.pkrPrice : firstTier.usdtPrice;
              }
            }
          }
          for (const addonId of selectedAddonIds) {
            const addon = state.addons.find((a) => a.id === addonId && a.isActive);
            if (addon) subtotal += currency === "PKR" ? addon.pkrPrice : addon.usdtPrice;
          }

          const now = new Date().toISOString();
          const quote: CustomQuoteRequest = {
            id: `qt-${crypto.randomUUID().slice(0, 8)}`,
            name,
            email,
            phone,
            company,
            serviceSlug,
            packageId,
            selectedAddonIds,
            budgetRange,
            timeline,
            projectDetails,
            currency,
            countryCode: geo.countryCode,
            estimatedSubtotal: subtotal > 0 ? roundMoney(subtotal) : null,
            adminQuoteTotal: null,
            adminLineItems: [],
            adminMilestones: [],
            adminValidUntil: null,
            adminNotes: "",
            status: "new",
            createdAt: now,
            updatedAt: now,
          };

          state.quotes.unshift(quote);
          if (state.quotes.length > 500) state.quotes.length = 500;
          savePricingState(state);

          // Mirror into Supabase quote_requests when configured (best-effort)
          if (isSupabaseServerConfigured()) {
            try {
              const { supabaseAdmin: typed } = await import("@/integrations/supabase/legacy-client.server");
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              const admin = typed as any;
              await admin.from("quote_requests").insert({
                name,
                email,
                phone: phone || null,
                company: company || null,
                service: packageId ? `Package: ${packageId}` : serviceSlug || "Custom Quote",
                budget: budgetRange || (subtotal > 0 ? `${subtotal} ${currency}` : null),
                timeline: timeline || null,
                message: `[${currency} | ${geo.countryCode}] ${projectDetails}`,
                status: "new",
              });
            } catch {
              // Keep local record
            }
          }

          return Response.json(
            {
              ok: true,
              quoteId: quote.id,
              currency: quote.currency,
              estimatedSubtotal: quote.estimatedSubtotal,
            },
            { status: 201 },
          );
        } catch (err) {
          console.error("[api/pricing/quotes] failed", err);
          return Response.json({ ok: false, error: "Unable to submit quote request" }, { status: 500 });
        }
      },
    },
  },
});
