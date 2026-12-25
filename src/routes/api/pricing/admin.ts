import crypto from "node:crypto";
import { createFileRoute } from "@tanstack/react-router";
import {
  appendHistory,
  isSupabaseServerConfigured,
  issuePreviewAdminToken,
  loadPricingState,
  safeExternalUrl,
  savePricingState,
  verifyPricingAdminRequest,
} from "@/lib/pricing-store.server";
import {
  roundMoney,
  type CompetitorRecord,
  type CustomQuoteLineItem,
  type CustomQuoteMilestone,
  type PricingAddon,
  type PricingDiscount,
  type PricingPackage,
  type PricingService,
  type PricingServiceTier,
} from "@/lib/pricing-types";

function nonNegNum(v: unknown, fallback = 0): number {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? roundMoney(n) : fallback;
}

function nullableNonNegNum(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? roundMoney(n) : null;
}

function str(v: unknown, max = 500): string {
  return String(v ?? "").trim().slice(0, max);
}

function strArr(v: unknown, maxItems = 40): string[] {
  if (!Array.isArray(v)) return [];
  return v
    .map((x) => String(x ?? "").trim())
    .filter(Boolean)
    .slice(0, maxItems);
}

function slugify(v: string): string {
  return v
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function sanitizeAdminState() {
  const s = loadPricingState();
  const { adminPasscodeHash: _hidden, ...publicAdmin } = s;
  return publicAdmin;
}

export const Route = createFileRoute("/api/pricing/admin")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const auth = await verifyPricingAdminRequest(request);
        if (!auth.ok) {
          return Response.json(
            {
              ok: false,
              error: auth.error,
              needsSetup: Boolean(auth.needsSetup),
              authMode: auth.mode,
            },
            { status: auth.status, headers: { "Cache-Control": "no-store" } },
          );
        }
        return Response.json(
          {
            ok: true,
            authMode: auth.mode,
            actor: auth.actor,
            data: sanitizeAdminState(),
          },
          { status: 200, headers: { "Cache-Control": "no-store" } },
        );
      },

      POST: async ({ request }) => {
        let body: Record<string, unknown>;
        try {
          const raw = await request.text();
          if (raw.length > 200_000) {
            return Response.json({ ok: false, error: "Payload too large" }, { status: 413 });
          }
          body = JSON.parse(raw) as Record<string, unknown>;
        } catch {
          return Response.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
        }

        const action = str(body["action"], 60);

        // ── Preview-mode passcode login (disabled when Supabase is configured) ──
        if (action === "authClaim" || action === "authLogin") {
          if (isSupabaseServerConfigured()) {
            return Response.json(
              { ok: false, error: "Use Supabase Admin Sign-In in production." },
              { status: 400 },
            );
          }
          if (action === "authClaim") {
            return Response.json(
              { ok: false, error: "First-use claiming is disabled. Configure PRICING_ADMIN_PASSCODE as a server secret." },
              { status: 403 },
            );
          }

          const passcode = str(body["passcode"], 120);
          if (passcode.length < 6) {
            return Response.json(
              { ok: false, error: "Passcode must be at least 6 characters." },
              { status: 400 },
            );
          }
          const envPasscode = (process.env["PRICING_ADMIN_PASSCODE"] ?? "").trim();
          if (!envPasscode) {
            return Response.json(
              { ok: false, needsSetup: true, error: "Pricing admin login is not configured. Set PRICING_ADMIN_PASSCODE on the server." },
              { status: 503 },
            );
          }
          const a = Buffer.from(passcode);
          const b = Buffer.from(envPasscode);
          if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
            return Response.json({ ok: false, error: "Invalid passcode." }, { status: 401 });
          }
          return Response.json({ ok: true, token: issuePreviewAdminToken() });
        }

        // ── All mutations require verified admin auth ──
        const auth = await verifyPricingAdminRequest(request);
        if (!auth.ok) {
          return Response.json(
            { ok: false, error: auth.error, needsSetup: Boolean(auth.needsSetup), authMode: auth.mode },
            { status: auth.status },
          );
        }

        const state = loadPricingState();
        const payload = (body["payload"] ?? {}) as Record<string, unknown>;

        switch (action) {
          case "upsertService": {
            const title = str(payload["title"], 140);
            const rawSlug = str(payload["slug"], 100) || slugify(title);
            const slug = slugify(rawSlug);
            if (!title || !slug) {
              return Response.json({ ok: false, error: "Service title and slug are required." }, { status: 400 });
            }
            const id = str(payload["id"], 100) || `svc-${slug}`;
            const idx = state.services.findIndex((s) => s.id === id);
            const billingRaw = str(payload["billingModel"], 20);
            const billingModel =
              billingRaw === "monthly" || billingRaw === "hybrid" ? billingRaw : "one_time";

            const record: PricingService = {
              id,
              slug,
              title,
              headline: str(payload["headline"], 180) || title,
              categoryId: str(payload["categoryId"], 80) || state.categories[0]?.id || "cat-get-customers",
              description: str(payload["description"], 1200),
              benefits: strArr(payload["benefits"], 20),
              deliverables: strArr(payload["deliverables"], 25),
              billingModel,
              turnaround: str(payload["turnaround"], 100) || "Custom timeline",
              targetAudience: str(payload["targetAudience"], 400),
              imageUrl: safeExternalUrl(str(payload["imageUrl"], 500)) || (str(payload["imageUrl"], 500).startsWith("/") ? str(payload["imageUrl"], 500) : ""),
              techRequirements: strArr(payload["techRequirements"], 20),
              relatedServiceSlugs: strArr(payload["relatedServiceSlugs"], 10),
              faqs: Array.isArray(payload["faqs"])
                ? payload["faqs"]
                    .map((f) => {
                      const o = f as Record<string, unknown>;
                      return { question: str(o["question"], 300), answer: str(o["answer"], 1200) };
                    })
                    .filter((f) => f.question && f.answer)
                : idx >= 0
                  ? state.services[idx]!.faqs
                  : [],
              seoTitle: str(payload["seoTitle"], 120) || `${title} Pricing | AYMO DIGITAL`,
              seoDescription: str(payload["seoDescription"], 240) || str(payload["description"], 200),
              isFeatured: Boolean(payload["isFeatured"]),
              isActive: payload["isActive"] !== false,
              sortOrder: Math.max(0, Math.round(Number(payload["sortOrder"] ?? state.services.length + 1))),
            };

            if (idx >= 0) state.services[idx] = record;
            else state.services.push(record);

            savePricingState(state);
            return Response.json({ ok: true, data: sanitizeAdminState() });
          }

          case "deleteService": {
            const id = str(payload["id"], 100);
            const target = state.services.find((s) => s.id === id);
            if (!target) return Response.json({ ok: false, error: "Service not found" }, { status: 404 });
            state.services = state.services.filter((s) => s.id !== id);
            state.tiers = state.tiers.filter((t) => t.serviceId !== id);
            savePricingState(state);
            return Response.json({ ok: true, data: sanitizeAdminState() });
          }

          case "upsertTier": {
            const serviceId = str(payload["serviceId"], 100);
            const name = str(payload["name"], 120);
            if (!serviceId || !name) {
              return Response.json({ ok: false, error: "Service and tier name are required." }, { status: 400 });
            }
            const id = str(payload["id"], 100) || `tier-${crypto.randomUUID().slice(0, 8)}`;
            const idx = state.tiers.findIndex((t) => t.id === id);
            const prev = idx >= 0 ? state.tiers[idx]! : null;

            const freqRaw = str(payload["billingFrequency"], 20);
            const billingFrequency: PricingServiceTier["billingFrequency"] =
              freqRaw === "monthly" ||
              freqRaw === "quarterly" ||
              freqRaw === "annual" ||
              freqRaw === "one_time" ||
              freqRaw === "custom"
                ? freqRaw
                : "one_time";

            const levelRaw = str(payload["tierLevel"], 20);
            const tierLevel: PricingServiceTier["tierLevel"] =
              levelRaw === "starter" ||
              levelRaw === "standard" ||
              levelRaw === "professional" ||
              levelRaw === "premium" ||
              levelRaw === "enterprise" ||
              levelRaw === "custom"
                ? levelRaw
                : "standard";

            const record: PricingServiceTier = {
              id,
              serviceId,
              name,
              tierLevel,
              description: str(payload["description"], 600),
              billingFrequency,
              deliveryTimeline: str(payload["deliveryTimeline"], 100),
              features: strArr(payload["features"], 30),
              deliverables: strArr(payload["deliverables"], 25),
              pkrPrice: nonNegNum(payload["pkrPrice"]),
              pkrBenchmarkPrice: nonNegNum(payload["pkrBenchmarkPrice"]),
              pkrOriginalPrice: nullableNonNegNum(payload["pkrOriginalPrice"]),
              pkrDeliveryCost: nonNegNum(payload["pkrDeliveryCost"]),
              pkrOverheadCost: nonNegNum(payload["pkrOverheadCost"]),
              pkrPaymentFeePct: Math.min(25, nonNegNum(payload["pkrPaymentFeePct"], 2.5)),
              pkrMinPrice: nonNegNum(payload["pkrMinPrice"]),
              usdtPrice: nonNegNum(payload["usdtPrice"]),
              usdtBenchmarkPrice: nonNegNum(payload["usdtBenchmarkPrice"]),
              usdtOriginalPrice: nullableNonNegNum(payload["usdtOriginalPrice"]),
              usdtDeliveryCost: nonNegNum(payload["usdtDeliveryCost"]),
              usdtOverheadCost: nonNegNum(payload["usdtOverheadCost"]),
              usdtPaymentFeePct: Math.min(25, nonNegNum(payload["usdtPaymentFeePct"], 1.5)),
              usdtMinPrice: nonNegNum(payload["usdtMinPrice"]),
              showOriginalPrice: Boolean(payload["showOriginalPrice"]),
              isPopular: Boolean(payload["isPopular"]),
              isCustomQuote: Boolean(payload["isCustomQuote"]),
              isStartingPrice: Boolean(payload["isStartingPrice"]),
              requiresApproval: Boolean(payload["requiresApproval"]),
              approvalNotes: str(payload["approvalNotes"], 400),
              priceVisible: payload["priceVisible"] !== false,
              sortOrder: Math.max(0, Math.round(Number(payload["sortOrder"] ?? 1))),
              isActive: payload["isActive"] !== false,
            };

            if (idx >= 0) state.tiers[idx] = record;
            else state.tiers.push(record);

            appendHistory(state, {
              entityType: "tier",
              entityId: id,
              entityName: name,
              currency: "PKR / USDT",
              previousValue: prev
                ? { pkrPrice: prev.pkrPrice, usdtPrice: prev.usdtPrice, isActive: prev.isActive }
                : null,
              newValue: { pkrPrice: record.pkrPrice, usdtPrice: record.usdtPrice, isActive: record.isActive },
              reason: str(payload["reason"], 300) || (prev ? "Admin updated service tier pricing" : "Admin created service tier"),
              approvedBy: auth.actor,
            });

            savePricingState(state);
            return Response.json({ ok: true, data: sanitizeAdminState() });
          }

          case "deleteTier": {
            const id = str(payload["id"], 100);
            state.tiers = state.tiers.filter((t) => t.id !== id);
            // Clean dangling references from packages
            for (const pkg of state.packages) {
              pkg.includedTierIds = pkg.includedTierIds.filter((tid) => tid !== id);
            }
            savePricingState(state);
            return Response.json({ ok: true, data: sanitizeAdminState() });
          }

          case "approveTierPrice": {
            const id = str(payload["id"], 100);
            const tier = state.tiers.find((t) => t.id === id);
            if (!tier) return Response.json({ ok: false, error: "Tier not found" }, { status: 404 });
            tier.requiresApproval = false;
            appendHistory(state, {
              entityType: "tier",
              entityId: tier.id,
              entityName: tier.name,
              currency: "PKR / USDT",
              previousValue: { requiresApproval: true },
              newValue: { requiresApproval: false, pkrPrice: tier.pkrPrice, usdtPrice: tier.usdtPrice },
              reason: str(payload["reason"], 300) || "Approved by admin after margin review",
              approvedBy: auth.actor,
            });
            savePricingState(state);
            return Response.json({ ok: true, data: sanitizeAdminState() });
          }

          case "upsertPackage": {
            const name = str(payload["name"], 140);
            const slug = slugify(str(payload["slug"], 100) || name);
            if (!name || !slug) {
              return Response.json({ ok: false, error: "Package name and slug are required." }, { status: 400 });
            }
            const id = str(payload["id"], 100) || `pkg-${slug}`;
            const idx = state.packages.findIndex((p) => p.id === id);
            const prev = idx >= 0 ? state.packages[idx]! : null;
            const bRaw = str(payload["billingFrequency"], 20);
            const billingFrequency: PricingPackage["billingFrequency"] =
              bRaw === "monthly" || bRaw === "hybrid" || bRaw === "custom" ? bRaw : "one_time";
            const lRaw = str(payload["tierLevel"], 20);
            const tierLevel: PricingPackage["tierLevel"] =
              lRaw === "starter" ||
              lRaw === "standard" ||
              lRaw === "professional" ||
              lRaw === "premium" ||
              lRaw === "enterprise" ||
              lRaw === "custom"
                ? lRaw
                : "standard";

            const record: PricingPackage = {
              id,
              slug,
              name,
              tierLevel,
              tagline: str(payload["tagline"], 280),
              idealCustomer: str(payload["idealCustomer"], 320),
              description: str(payload["description"], 800),
              billingFrequency,
              durationLabel: str(payload["durationLabel"], 120),
              deliveryTimeline: str(payload["deliveryTimeline"], 120),
              supportPeriod: str(payload["supportPeriod"], 120),
              includedTierIds: strArr(payload["includedTierIds"], 20),
              includedServiceLabels: strArr(payload["includedServiceLabels"], 25),
              includedFeatures: strArr(payload["includedFeatures"], 30),
              excludedFeatures: strArr(payload["excludedFeatures"], 20),
              monthlyLimits: strArr(payload["monthlyLimits"], 20),
              faqs: Array.isArray(payload["faqs"])
                ? payload["faqs"]
                    .map((f) => {
                      const o = f as Record<string, unknown>;
                      return { question: str(o["question"], 300), answer: str(o["answer"], 1200) };
                    })
                    .filter((f) => f.question && f.answer)
                : prev?.faqs ?? [],
              pkrPrice: nonNegNum(payload["pkrPrice"]),
              pkrOriginalReferencePrice: nullableNonNegNum(payload["pkrOriginalReferencePrice"]),
              pkrDeliveryCost: nonNegNum(payload["pkrDeliveryCost"]),
              usdtPrice: nonNegNum(payload["usdtPrice"]),
              usdtOriginalReferencePrice: nullableNonNegNum(payload["usdtOriginalReferencePrice"]),
              usdtDeliveryCost: nonNegNum(payload["usdtDeliveryCost"]),
              isPopular: Boolean(payload["isPopular"]),
              isCustomQuote: Boolean(payload["isCustomQuote"]),
              isActive: payload["isActive"] !== false,
              sortOrder: Math.max(0, Math.round(Number(payload["sortOrder"] ?? state.packages.length + 1))),
            };

            if (idx >= 0) state.packages[idx] = record;
            else state.packages.push(record);

            appendHistory(state, {
              entityType: "package",
              entityId: id,
              entityName: name,
              currency: "PKR / USDT",
              previousValue: prev ? { pkrPrice: prev.pkrPrice, usdtPrice: prev.usdtPrice } : null,
              newValue: { pkrPrice: record.pkrPrice, usdtPrice: record.usdtPrice },
              reason: prev ? "Admin updated package" : "Admin created package",
              approvedBy: auth.actor,
            });
            savePricingState(state);
            return Response.json({ ok: true, data: sanitizeAdminState() });
          }

          case "duplicatePackage": {
            const id = str(payload["id"], 100);
            const src = state.packages.find((p) => p.id === id);
            if (!src) return Response.json({ ok: false, error: "Package not found" }, { status: 404 });
            const suffix = crypto.randomUUID().slice(0, 4);
            const clone: PricingPackage = {
              ...structuredClone(src),
              id: `pkg-${src.slug}-${suffix}`,
              slug: `${src.slug}-${suffix}`,
              name: `${src.name} (Copy)`,
              isActive: false,
              isPopular: false,
              sortOrder: state.packages.length + 1,
            };
            state.packages.push(clone);
            savePricingState(state);
            return Response.json({ ok: true, data: sanitizeAdminState() });
          }

          case "deletePackage": {
            const id = str(payload["id"], 100);
            state.packages = state.packages.filter((p) => p.id !== id);
            savePricingState(state);
            return Response.json({ ok: true, data: sanitizeAdminState() });
          }

          case "upsertAddon": {
            const name = str(payload["name"], 120);
            const slug = slugify(str(payload["slug"], 100) || name);
            if (!name || !slug) {
              return Response.json({ ok: false, error: "Add-on name is required." }, { status: 400 });
            }
            const id = str(payload["id"], 100) || `addon-${slug}`;
            const idx = state.addons.findIndex((a) => a.id === id);
            const bRaw = str(payload["billingFrequency"], 20);
            const billingFrequency: PricingAddon["billingFrequency"] =
              bRaw === "monthly" || bRaw === "per_unit" ? bRaw : "one_time";

            const record: PricingAddon = {
              id,
              slug,
              name,
              description: str(payload["description"], 400),
              billingFrequency,
              unitLabel: str(payload["unitLabel"], 40) || (billingFrequency === "monthly" ? "/month" : "one-time"),
              pkrPrice: nonNegNum(payload["pkrPrice"]),
              pkrDeliveryCost: nonNegNum(payload["pkrDeliveryCost"]),
              usdtPrice: nonNegNum(payload["usdtPrice"]),
              usdtDeliveryCost: nonNegNum(payload["usdtDeliveryCost"]),
              compatibleServiceSlugs: strArr(payload["compatibleServiceSlugs"], 20),
              sortOrder: Math.max(0, Math.round(Number(payload["sortOrder"] ?? state.addons.length + 1))),
              isActive: payload["isActive"] !== false,
            };

            if (idx >= 0) state.addons[idx] = record;
            else state.addons.push(record);
            appendHistory(state, {
              entityType: "addon",
              entityId: id,
              entityName: name,
              currency: "PKR / USDT",
              previousValue: null,
              newValue: { pkrPrice: record.pkrPrice, usdtPrice: record.usdtPrice },
              reason: idx >= 0 ? "Admin updated add-on" : "Admin created add-on",
              approvedBy: auth.actor,
            });
            savePricingState(state);
            return Response.json({ ok: true, data: sanitizeAdminState() });
          }

          case "deleteAddon": {
            const id = str(payload["id"], 100);
            state.addons = state.addons.filter((a) => a.id !== id);
            savePricingState(state);
            return Response.json({ ok: true, data: sanitizeAdminState() });
          }

          case "upsertDiscount": {
            const name = str(payload["name"], 120);
            if (!name) return Response.json({ ok: false, error: "Discount name required." }, { status: 400 });
            const id = str(payload["id"], 100) || `disc-${crypto.randomUUID().slice(0, 8)}`;
            const idx = state.discounts.findIndex((d) => d.id === id);
            const scopeRaw = str(payload["scope"], 20);
            const scope: PricingDiscount["scope"] =
              scopeRaw === "service" || scopeRaw === "package" || scopeRaw === "addon" ? scopeRaw : "all";
            const record: PricingDiscount = {
              id,
              code: str(payload["code"], 40).toUpperCase(),
              name,
              description: str(payload["description"], 300),
              discountType: payload["discountType"] === "fixed" ? "fixed" : "percentage",
              valuePkr: nonNegNum(payload["valuePkr"]),
              valueUsdt: nonNegNum(payload["valueUsdt"]),
              scope,
              targetIds: strArr(payload["targetIds"], 30),
              validFrom: str(payload["validFrom"], 40) || null,
              validUntil: str(payload["validUntil"], 40) || null,
              isActive: Boolean(payload["isActive"]),
            };
            if (idx >= 0) state.discounts[idx] = record;
            else state.discounts.push(record);
            appendHistory(state, {
              entityType: "discount",
              entityId: id,
              entityName: name,
              currency: "PKR / USDT",
              previousValue: null,
              newValue: { isActive: record.isActive, valuePkr: record.valuePkr, valueUsdt: record.valueUsdt },
              reason: idx >= 0 ? "Admin updated promotion" : "Admin created promotion",
              approvedBy: auth.actor,
            });
            savePricingState(state);
            return Response.json({ ok: true, data: sanitizeAdminState() });
          }

          case "deleteDiscount": {
            const id = str(payload["id"], 100);
            state.discounts = state.discounts.filter((d) => d.id !== id);
            savePricingState(state);
            return Response.json({ ok: true, data: sanitizeAdminState() });
          }

          case "upsertCompetitor": {
            const competitorName = str(payload["competitorName"], 140);
            const websiteUrl = safeExternalUrl(str(payload["websiteUrl"], 400));
            const sourceUrl = safeExternalUrl(str(payload["sourceUrl"], 500)) || websiteUrl;
            if (!competitorName || !websiteUrl) {
              return Response.json(
                { ok: false, error: "Competitor name and valid http(s) website URL are required." },
                { status: 400 },
              );
            }
            const id = str(payload["id"], 100) || `cmp-${crypto.randomUUID().slice(0, 8)}`;
            const idx = state.competitors.findIndex((c) => c.id === id);
            const marketRaw = str(payload["market"], 10).toUpperCase();
            const market: CompetitorRecord["market"] =
              marketRaw === "PK" || marketRaw === "US" || marketRaw === "UK" || marketRaw === "UAE"
                ? marketRaw
                : "GLOBAL";
            const classRaw = str(payload["priceClassification"], 30);
            const priceClassification: CompetitorRecord["priceClassification"] =
              classRaw === "verified_published" ||
              classRaw === "starting_price" ||
              classRaw === "price_range" ||
              classRaw === "custom_quote"
                ? classRaw
                : "unavailable";
            const billRaw = str(payload["billingType"], 20);
            const billingType: CompetitorRecord["billingType"] =
              billRaw === "one_time" || billRaw === "monthly" || billRaw === "hourly" || billRaw === "annual"
                ? billRaw
                : "custom";

            const today = new Date().toISOString().slice(0, 10);
            const record: CompetitorRecord = {
              id,
              competitorName,
              websiteUrl,
              country: str(payload["country"], 80) || market,
              market,
              serviceSlug: str(payload["serviceSlug"], 80),
              serviceLabel: str(payload["serviceLabel"], 160),
              publishedPrice: nullableNonNegNum(payload["publishedPrice"]),
              publishedPriceMax: nullableNonNegNum(payload["publishedPriceMax"]),
              currency: str(payload["currency"], 10).toUpperCase() || "USD",
              billingType,
              priceClassification,
              includedFeatures: str(payload["includedFeatures"], 800),
              sourceUrl,
              researchedAt: str(payload["researchedAt"], 10) || today,
              lastVerifiedAt: str(payload["lastVerifiedAt"], 10) || today,
              researchNotes: str(payload["researchNotes"], 600),
            };
            if (idx >= 0) state.competitors[idx] = record;
            else state.competitors.push(record);
            savePricingState(state);
            return Response.json({ ok: true, data: sanitizeAdminState() });
          }

          case "markCompetitorVerified": {
            const id = str(payload["id"], 100);
            const rec = state.competitors.find((c) => c.id === id);
            if (!rec) return Response.json({ ok: false, error: "Record not found" }, { status: 404 });
            rec.lastVerifiedAt = new Date().toISOString().slice(0, 10);
            savePricingState(state);
            return Response.json({ ok: true, data: sanitizeAdminState() });
          }

          case "deleteCompetitor": {
            const id = str(payload["id"], 100);
            state.competitors = state.competitors.filter((c) => c.id !== id);
            savePricingState(state);
            return Response.json({ ok: true, data: sanitizeAdminState() });
          }

          case "updateGeoSettings": {
            const prev = { ...state.geoSettings };
            state.geoSettings = {
              autoDetectEnabled: payload["autoDetectEnabled"] !== false,
              pakistanCountryCode: str(payload["pakistanCountryCode"], 4).toUpperCase() || "PK",
              pakistanCurrency: "PKR",
              internationalCurrency: "USDT",
              fallbackCurrency: payload["fallbackCurrency"] === "PKR" ? "PKR" : "USDT",
              fallbackNotice:
                str(payload["fallbackNotice"], 320) ||
                "Location could not be verified automatically. Showing international USDT pricing.",
              allowAdminTestOverride: payload["allowAdminTestOverride"] !== false,
              internalFxRatePkrPerUsdt: nullableNonNegNum(payload["internalFxRatePkrPerUsdt"]),
              internalFxSource: str(payload["internalFxSource"], 200),
              internalFxUpdatedAt: str(payload["internalFxUpdatedAt"], 10) || null,
            };
            appendHistory(state, {
              entityType: "geo_settings",
              entityId: "default",
              entityName: "Geolocation & Currency Policy",
              currency: "PKR / USDT",
              previousValue: {
                autoDetectEnabled: prev.autoDetectEnabled,
                fallbackCurrency: prev.fallbackCurrency,
              },
              newValue: {
                autoDetectEnabled: state.geoSettings.autoDetectEnabled,
                fallbackCurrency: state.geoSettings.fallbackCurrency,
              },
              reason: "Admin updated IP geolocation currency settings",
              approvedBy: auth.actor,
            });
            savePricingState(state);
            return Response.json({ ok: true, data: sanitizeAdminState() });
          }

          case "updateQuote": {
            const id = str(payload["id"], 100);
            const q = state.quotes.find((x) => x.id === id);
            if (!q) return Response.json({ ok: false, error: "Quote not found" }, { status: 404 });
            const statusRaw = str(payload["status"], 20);
            if (
              statusRaw === "new" ||
              statusRaw === "reviewing" ||
              statusRaw === "quoted" ||
              statusRaw === "accepted" ||
              statusRaw === "declined"
            ) {
              q.status = statusRaw;
            }
            if (Array.isArray(payload["adminLineItems"])) {
              q.adminLineItems = payload["adminLineItems"].slice(0, 30).map((li) => {
                const o = li as Record<string, unknown>;
                const item: CustomQuoteLineItem = {
                  label: str(o["label"], 200),
                  quantity: Math.max(1, nonNegNum(o["quantity"], 1)),
                  unitPrice: nonNegNum(o["unitPrice"], 0),
                  billingFrequency: (str(o["billingFrequency"], 20) as CustomQuoteLineItem["billingFrequency"]) || "one_time",
                };
                return item;
              });
              q.adminQuoteTotal = roundMoney(
                q.adminLineItems.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0),
              );
            } else if (payload["adminQuoteTotal"] !== undefined) {
              q.adminQuoteTotal = nullableNonNegNum(payload["adminQuoteTotal"]);
            }
            if (Array.isArray(payload["adminMilestones"])) {
              q.adminMilestones = payload["adminMilestones"].slice(0, 12).map((m) => {
                const o = m as Record<string, unknown>;
                const ms: CustomQuoteMilestone = {
                  title: str(o["title"], 160),
                  percentage: Math.min(100, nonNegNum(o["percentage"], 0)),
                  dueLabel: str(o["dueLabel"], 100),
                };
                return ms;
              });
            }
            q.adminValidUntil = str(payload["adminValidUntil"], 10) || q.adminValidUntil;
            q.adminNotes = str(payload["adminNotes"], 2000);
            q.updatedAt = new Date().toISOString();
            savePricingState(state);
            return Response.json({ ok: true, data: sanitizeAdminState() });
          }

          default:
            return Response.json({ ok: false, error: `Unknown action: ${action}` }, { status: 400 });
        }
      },
    },
  },
});
