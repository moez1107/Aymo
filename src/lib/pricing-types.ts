/**
 * Shared types, decimal-safe currency formatters, and profitability/bundle
 * calculation helpers for the AYMO DIGITAL dynamic pricing system.
 *
 * Currency rule (enforced strictly via server-side IP geolocation):
 * - Pakistan IP ("PK")  -> "PKR"  (formatted as "Rs. 40,000")
 * - All non-Pakistan IP -> "USDT" (formatted as "250 USDT")
 */

export type DisplayCurrency = "PKR" | "USDT";
export type BillingFrequency = "one_time" | "monthly" | "quarterly" | "annual" | "per_unit" | "hybrid" | "custom";
export type TierLevel = "starter" | "standard" | "professional" | "premium" | "enterprise" | "custom";
export type MarketCode = "PK" | "US" | "UK" | "UAE" | "GLOBAL";
export type PriceClassification =
  | "verified_published"
  | "starting_price"
  | "price_range"
  | "custom_quote"
  | "unavailable";

export interface PricingCategory {
  id: string;
  slug: string;
  name: string;
  description: string;
  sortOrder: number;
  isActive: boolean;
}

export interface PricingFaq {
  question: string;
  answer: string;
}

export interface PricingService {
  id: string;
  slug: string;
  title: string;
  headline: string;
  categoryId: string;
  description: string;
  benefits: string[];
  deliverables: string[];
  billingModel: "one_time" | "monthly" | "hybrid";
  turnaround: string;
  targetAudience: string;
  imageUrl: string;
  techRequirements: string[];
  relatedServiceSlugs: string[];
  faqs: PricingFaq[];
  seoTitle: string;
  seoDescription: string;
  isFeatured: boolean;
  isActive: boolean;
  sortOrder: number;
}

export interface PricingServiceTier {
  id: string;
  serviceId: string;
  name: string;
  tierLevel: TierLevel;
  description: string;
  billingFrequency: BillingFrequency;
  deliveryTimeline: string;
  features: string[];
  deliverables: string[];
  // Pakistan (PKR) — independently researched & stored
  pkrPrice: number;
  pkrBenchmarkPrice: number;
  pkrOriginalPrice: number | null;
  pkrDeliveryCost: number;
  pkrOverheadCost: number;
  pkrPaymentFeePct: number;
  pkrMinPrice: number;
  // International (USDT) — independently researched & stored
  usdtPrice: number;
  usdtBenchmarkPrice: number;
  usdtOriginalPrice: number | null;
  usdtDeliveryCost: number;
  usdtOverheadCost: number;
  usdtPaymentFeePct: number;
  usdtMinPrice: number;
  // Transparency & approval governance
  showOriginalPrice: boolean;
  isPopular: boolean;
  isCustomQuote: boolean;
  isStartingPrice: boolean;
  requiresApproval: boolean;
  approvalNotes: string;
  priceVisible: boolean;
  sortOrder: number;
  isActive: boolean;
}

export interface PricingAddon {
  id: string;
  slug: string;
  name: string;
  description: string;
  billingFrequency: "one_time" | "monthly" | "per_unit";
  unitLabel: string;
  pkrPrice: number;
  pkrDeliveryCost: number;
  usdtPrice: number;
  usdtDeliveryCost: number;
  compatibleServiceSlugs: string[];
  sortOrder: number;
  isActive: boolean;
}

export interface PricingPackage {
  id: string;
  slug: string;
  name: string;
  tierLevel: TierLevel;
  tagline: string;
  idealCustomer: string;
  description: string;
  billingFrequency: "one_time" | "monthly" | "hybrid" | "custom";
  durationLabel: string;
  deliveryTimeline: string;
  supportPeriod: string;
  includedTierIds: string[];
  includedServiceLabels: string[];
  includedFeatures: string[];
  excludedFeatures: string[];
  monthlyLimits: string[];
  faqs: PricingFaq[];
  pkrPrice: number;
  pkrOriginalReferencePrice: number | null;
  pkrDeliveryCost: number;
  usdtPrice: number;
  usdtOriginalReferencePrice: number | null;
  usdtDeliveryCost: number;
  isPopular: boolean;
  isCustomQuote: boolean;
  isActive: boolean;
  sortOrder: number;
}

export interface PricingDiscount {
  id: string;
  code: string;
  name: string;
  description: string;
  discountType: "percentage" | "fixed";
  valuePkr: number;
  valueUsdt: number;
  scope: "all" | "service" | "package" | "addon";
  targetIds: string[];
  validFrom: string | null;
  validUntil: string | null;
  isActive: boolean;
}

export interface CompetitorRecord {
  id: string;
  competitorName: string;
  websiteUrl: string;
  country: string;
  market: MarketCode;
  serviceSlug: string;
  serviceLabel: string;
  publishedPrice: number | null;
  publishedPriceMax: number | null;
  currency: string;
  billingType: "one_time" | "monthly" | "hourly" | "annual" | "custom";
  priceClassification: PriceClassification;
  includedFeatures: string;
  sourceUrl: string;
  researchedAt: string; // YYYY-MM-DD
  lastVerifiedAt: string; // YYYY-MM-DD
  researchNotes: string;
}

export interface GeolocationSettings {
  autoDetectEnabled: boolean;
  pakistanCountryCode: string;
  pakistanCurrency: "PKR";
  internationalCurrency: "USDT";
  fallbackCurrency: DisplayCurrency;
  fallbackNotice: string;
  allowAdminTestOverride: boolean;
  internalFxRatePkrPerUsdt: number | null;
  internalFxSource: string;
  internalFxUpdatedAt: string | null;
}

export interface PricingHistoryEntry {
  id: string;
  entityType: "tier" | "package" | "addon" | "discount" | "geo_settings" | "competitor";
  entityId: string;
  entityName: string;
  currency: string | null;
  previousValue: Record<string, unknown> | null;
  newValue: Record<string, unknown> | null;
  reason: string;
  approvedBy: string;
  createdAt: string;
}

export interface CustomQuoteLineItem {
  label: string;
  quantity: number;
  unitPrice: number;
  billingFrequency: BillingFrequency;
}

export interface CustomQuoteMilestone {
  title: string;
  percentage: number;
  dueLabel: string;
}

export interface CustomQuoteRequest {
  id: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  serviceSlug: string;
  packageId: string;
  selectedAddonIds: string[];
  budgetRange: string;
  timeline: string;
  projectDetails: string;
  currency: DisplayCurrency;
  countryCode: string;
  estimatedSubtotal: number | null;
  adminQuoteTotal: number | null;
  adminLineItems: CustomQuoteLineItem[];
  adminMilestones: CustomQuoteMilestone[];
  adminValidUntil: string | null;
  adminNotes: string;
  status: "new" | "reviewing" | "quoted" | "accepted" | "declined";
  createdAt: string;
  updatedAt: string;
}

export interface GeoStatRow {
  countryCode: string;
  currencyServed: DisplayCurrency;
  statDate: string;
  visitCount: number;
}

export interface GeoResolution {
  countryCode: string;
  countryName: string;
  currency: DisplayCurrency;
  isPakistan: boolean;
  verified: boolean;
  fallbackUsed: boolean;
  source: "header" | "ip_lookup" | "test_override" | "fallback";
  notice: string;
}

/** Public-facing tier shape (strips internal delivery costs, overhead & margins). */
export interface PublicTier {
  id: string;
  serviceId: string;
  name: string;
  tierLevel: TierLevel;
  description: string;
  billingFrequency: BillingFrequency;
  deliveryTimeline: string;
  features: string[];
  deliverables: string[];
  currency: DisplayCurrency;
  price: number;
  benchmarkPrice: number;
  originalPrice: number | null;
  showOriginalPrice: boolean;
  savingsVsBenchmark: number;
  savingsPctVsBenchmark: number;
  isPopular: boolean;
  isCustomQuote: boolean;
  isStartingPrice: boolean;
  priceVisible: boolean;
  sortOrder: number;
}

export interface PublicServiceWithTiers extends PricingService {
  categoryName: string;
  tiers: PublicTier[];
  minPrice: number | null;
}

export interface PublicAddon {
  id: string;
  slug: string;
  name: string;
  description: string;
  billingFrequency: "one_time" | "monthly" | "per_unit";
  unitLabel: string;
  currency: DisplayCurrency;
  price: number;
  compatibleServiceSlugs: string[];
  sortOrder: number;
}

export interface PublicPackage {
  id: string;
  slug: string;
  name: string;
  tierLevel: TierLevel;
  tagline: string;
  idealCustomer: string;
  description: string;
  billingFrequency: "one_time" | "monthly" | "hybrid" | "custom";
  durationLabel: string;
  deliveryTimeline: string;
  supportPeriod: string;
  includedTierIds: string[];
  includedServiceLabels: string[];
  includedFeatures: string[];
  excludedFeatures: string[];
  monthlyLimits: string[];
  faqs: PricingFaq[];
  currency: DisplayCurrency;
  price: number;
  individualServiceValue: number;
  genuineSavings: number;
  genuineSavingsPct: number;
  isPopular: boolean;
  isCustomQuote: boolean;
  sortOrder: number;
}

export interface PublicPricingResponse {
  geo: GeoResolution;
  categories: PricingCategory[];
  services: PublicServiceWithTiers[];
  packages: PublicPackage[];
  addons: PublicAddon[];
  activeDiscounts: {
    id: string;
    name: string;
    description: string;
    discountType: "percentage" | "fixed";
    value: number;
    scope: "all" | "service" | "package" | "addon";
    targetIds: string[];
    validUntil: string | null;
  }[];
  budgetRanges: string[];
  updatedAt: string;
}

export interface PricingStoreState {
  categories: PricingCategory[];
  services: PricingService[];
  tiers: PricingServiceTier[];
  addons: PricingAddon[];
  packages: PricingPackage[];
  discounts: PricingDiscount[];
  competitors: CompetitorRecord[];
  geoSettings: GeolocationSettings;
  history: PricingHistoryEntry[];
  quotes: CustomQuoteRequest[];
  geoStats: GeoStatRow[];
  adminPasscodeHash?: string | null;
  updatedAt: string;
}

/** Round to 2 decimals using integer cents math to avoid float drift. */
export function roundMoney(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/** Strict currency resolution rule: PK -> PKR, everything else -> USDT. */
export function resolveCurrencyForCountry(
  countryCode: string | null | undefined,
  pakistanCode = "PK",
  fallbackCurrency: DisplayCurrency = "USDT",
): DisplayCurrency {
  const code = String(countryCode ?? "").trim().toUpperCase();
  if (!code || code === "XX" || code === "T1" || code === "UNKNOWN") {
    return fallbackCurrency;
  }
  return code === pakistanCode.trim().toUpperCase() ? "PKR" : "USDT";
}

/** Format price consistently per Phase 4 rules (PKR -> Rs. 40,000 | USDT -> 250 USDT). */
export function formatMoney(amount: number, currency: DisplayCurrency): string {
  const rounded = roundMoney(amount);
  const hasFraction = Math.abs(rounded - Math.trunc(rounded)) > 0.001;
  if (currency === "PKR") {
    const formatted = new Intl.NumberFormat("en-PK", {
      minimumFractionDigits: hasFraction ? 2 : 0,
      maximumFractionDigits: hasFraction ? 2 : 0,
    }).format(rounded);
    return `Rs. ${formatted}`;
  }
  const formatted = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: hasFraction ? 2 : 0,
  }).format(rounded);
  return `${formatted} USDT`;
}

export function billingSuffix(freq: BillingFrequency): string {
  switch (freq) {
    case "monthly":
      return "/mo";
    case "quarterly":
      return "/qtr";
    case "annual":
      return "/yr";
    case "per_unit":
      return "/unit";
    case "one_time":
      return " one-time";
    case "hybrid":
      return " (build + monthly)";
    case "custom":
      return "";
  }
}

export function formatBillingLabel(freq: BillingFrequency): string {
  switch (freq) {
    case "monthly":
      return "Monthly retainer";
    case "quarterly":
      return "Quarterly";
    case "annual":
      return "Annual";
    case "per_unit":
      return "Per unit";
    case "one_time":
      return "One-time project";
    case "hybrid":
      return "Setup + monthly";
    case "custom":
      return "Custom quote";
  }
}

export function formatTierPrice(
  amount: number,
  currency: DisplayCurrency,
  freq: BillingFrequency,
  opts?: { isStarting?: boolean; isCustom?: boolean },
): string {
  if (opts?.isCustom) return "Custom Quote";
  const prefix = opts?.isStarting ? "From " : "";
  const suffix = freq === "one_time" ? "" : freq === "custom" ? "" : billingSuffix(freq);
  return `${prefix}${formatMoney(amount, currency)}${suffix}`;
}

/** Calculate exact unit economics for Admin profitability review. */
export function calculateMarginMetrics(input: {
  sellingPrice: number;
  benchmarkPrice: number;
  deliveryCost: number;
  overheadCost: number;
  paymentFeePct: number;
}): {
  paymentFee: number;
  totalCost: number;
  grossProfit: number;
  marginPct: number;
  savingsVsBenchmark: number;
  pctVsBenchmark: number;
  isBelowBenchmark: boolean;
  isProfitable: boolean;
} {
  const price = roundMoney(input.sellingPrice);
  const paymentFee = roundMoney((price * Math.max(0, input.paymentFeePct)) / 100);
  const totalCost = roundMoney(input.deliveryCost + input.overheadCost + paymentFee);
  const grossProfit = roundMoney(price - totalCost);
  const marginPct = price > 0 ? roundMoney((grossProfit / price) * 100) : 0;
  const benchmark = roundMoney(input.benchmarkPrice);
  const savingsVsBenchmark = benchmark > price ? roundMoney(benchmark - price) : 0;
  const pctVsBenchmark = benchmark > 0 ? roundMoney(((price - benchmark) / benchmark) * 100) : 0;
  return {
    paymentFee,
    totalCost,
    grossProfit,
    marginPct,
    savingsVsBenchmark,
    pctVsBenchmark,
    isBelowBenchmark: benchmark > 0 ? price < benchmark : false,
    isProfitable: grossProfit > 0,
  };
}

/** Only show a crossed-out original price when it is genuinely higher than selling price. */
export function isGenuineDiscount(originalPrice: number | null | undefined, sellingPrice: number): boolean {
  if (originalPrice === null || originalPrice === undefined) return false;
  return roundMoney(originalPrice) > roundMoney(sellingPrice) && sellingPrice > 0;
}

/** Mathematically compute combined individual value and genuine savings for a package. */
export function calculatePackageValue(
  pkg: PricingPackage,
  tiersById: Map<string, PricingServiceTier>,
  currency: DisplayCurrency,
): {
  individualValue: number;
  bundlePrice: number;
  genuineSavings: number;
  genuineSavingsPct: number;
  deliveryCost: number;
  expectedProfit: number;
  marginPct: number;
} {
  const sumFromTiers = pkg.includedTierIds.reduce((sum, id) => {
    const tier = tiersById.get(id);
    if (!tier) return sum;
    return sum + (currency === "PKR" ? tier.pkrPrice : tier.usdtPrice);
  }, 0);

  const fallbackRef =
    currency === "PKR" ? (pkg.pkrOriginalReferencePrice ?? 0) : (pkg.usdtOriginalReferencePrice ?? 0);
  const individualValue = roundMoney(sumFromTiers > 0 ? sumFromTiers : fallbackRef);
  const bundlePrice = roundMoney(currency === "PKR" ? pkg.pkrPrice : pkg.usdtPrice);
  const genuineSavings = individualValue > bundlePrice && bundlePrice > 0 ? roundMoney(individualValue - bundlePrice) : 0;
  const genuineSavingsPct =
    individualValue > 0 && genuineSavings > 0 ? roundMoney((genuineSavings / individualValue) * 100) : 0;
  const deliveryCost = roundMoney(currency === "PKR" ? pkg.pkrDeliveryCost : pkg.usdtDeliveryCost);
  const expectedProfit = roundMoney(bundlePrice - deliveryCost);
  const marginPct = bundlePrice > 0 ? roundMoney((expectedProfit / bundlePrice) * 100) : 0;

  return {
    individualValue,
    bundlePrice,
    genuineSavings,
    genuineSavingsPct,
    deliveryCost,
    expectedProfit,
    marginPct,
  };
}

export function buildBudgetRangesForCurrency(currency: DisplayCurrency): string[] {
  if (currency === "PKR") {
    return [
      "Under Rs. 75,000",
      "Rs. 75,000 – Rs. 200,000",
      "Rs. 200,000 – Rs. 500,000",
      "Rs. 500,000 – Rs. 1,500,000",
      "Rs. 1,500,000+",
      "Not sure yet — recommend scope",
    ];
  }
  return [
    "Under 500 USDT",
    "500 – 1,500 USDT",
    "1,500 – 4,000 USDT",
    "4,000 – 10,000 USDT",
    "10,000 USDT+",
    "Not sure yet — recommend scope",
  ];
}

export function isCompetitorStale(lastVerifiedAt: string, maxAgeDays = 90): boolean {
  const ts = Date.parse(lastVerifiedAt);
  if (Number.isNaN(ts)) return true;
  const ageMs = Date.now() - ts;
  return ageMs > maxAgeDays * 86_400_000;
}

export function toPublicPricingResponse(
  state: PricingStoreState,
  geo: GeoResolution,
): PublicPricingResponse {
  const currency = geo.currency;
  const catMap = new Map(state.categories.map((c) => [c.id, c.name]));
  const tiersById = new Map(state.tiers.map((t) => [t.id, t]));
  const now = Date.now();

  const activeServices = [...state.services]
    .filter((s) => s.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map<PublicServiceWithTiers>((s) => {
      const tiers = state.tiers
        .filter((t) => t.serviceId === s.id && t.isActive && t.priceVisible)
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map<PublicTier>((t) => {
          const price = roundMoney(currency === "PKR" ? t.pkrPrice : t.usdtPrice);
          const benchmarkPrice = roundMoney(currency === "PKR" ? t.pkrBenchmarkPrice : t.usdtBenchmarkPrice);
          const rawOriginal = currency === "PKR" ? t.pkrOriginalPrice : t.usdtOriginalPrice;
          const genuineOrig = t.showOriginalPrice && isGenuineDiscount(rawOriginal, price) ? rawOriginal : null;
          const savingsVsBenchmark =
            benchmarkPrice > price && price > 0 ? roundMoney(benchmarkPrice - price) : 0;
          const savingsPctVsBenchmark =
            benchmarkPrice > 0 && savingsVsBenchmark > 0
              ? roundMoney((savingsVsBenchmark / benchmarkPrice) * 100)
              : 0;
          return {
            id: t.id,
            serviceId: t.serviceId,
            name: t.name,
            tierLevel: t.tierLevel,
            description: t.description,
            billingFrequency: t.billingFrequency,
            deliveryTimeline: t.deliveryTimeline,
            features: t.features,
            deliverables: t.deliverables,
            currency,
            price,
            benchmarkPrice,
            originalPrice: genuineOrig,
            showOriginalPrice: Boolean(genuineOrig),
            savingsVsBenchmark,
            savingsPctVsBenchmark,
            isPopular: t.isPopular,
            isCustomQuote: t.isCustomQuote,
            isStartingPrice: t.isStartingPrice,
            priceVisible: t.priceVisible,
            sortOrder: t.sortOrder,
          };
        });

      const numericPrices = tiers.filter((t) => !t.isCustomQuote && t.price > 0).map((t) => t.price);
      return {
        ...s,
        categoryName: catMap.get(s.categoryId) ?? "Digital Growth",
        tiers,
        minPrice: numericPrices.length > 0 ? Math.min(...numericPrices) : null,
      };
    });

  const activePackages = [...state.packages]
    .filter((p) => p.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map<PublicPackage>((p) => {
      const calc = calculatePackageValue(p, tiersById, currency);
      return {
        id: p.id,
        slug: p.slug,
        name: p.name,
        tierLevel: p.tierLevel,
        tagline: p.tagline,
        idealCustomer: p.idealCustomer,
        description: p.description,
        billingFrequency: p.billingFrequency,
        durationLabel: p.durationLabel,
        deliveryTimeline: p.deliveryTimeline,
        supportPeriod: p.supportPeriod,
        includedTierIds: p.includedTierIds,
        includedServiceLabels: p.includedServiceLabels,
        includedFeatures: p.includedFeatures,
        excludedFeatures: p.excludedFeatures,
        monthlyLimits: p.monthlyLimits,
        faqs: p.faqs,
        currency,
        price: calc.bundlePrice,
        individualServiceValue: calc.individualValue,
        genuineSavings: calc.genuineSavings,
        genuineSavingsPct: calc.genuineSavingsPct,
        isPopular: p.isPopular,
        isCustomQuote: p.isCustomQuote,
        sortOrder: p.sortOrder,
      };
    });

  const activeAddons = [...state.addons]
    .filter((a) => a.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map<PublicAddon>((a) => ({
      id: a.id,
      slug: a.slug,
      name: a.name,
      description: a.description,
      billingFrequency: a.billingFrequency,
      unitLabel: a.unitLabel,
      currency,
      price: roundMoney(currency === "PKR" ? a.pkrPrice : a.usdtPrice),
      compatibleServiceSlugs: a.compatibleServiceSlugs,
      sortOrder: a.sortOrder,
    }));

  const activeDiscounts = state.discounts
    .filter((d) => {
      if (!d.isActive) return false;
      if (d.validFrom && Date.parse(d.validFrom) > now) return false;
      if (d.validUntil && Date.parse(d.validUntil) < now) return false;
      return true;
    })
    .map((d) => ({
      id: d.id,
      name: d.name,
      description: d.description,
      discountType: d.discountType,
      value: currency === "PKR" ? d.valuePkr : d.valueUsdt,
      scope: d.scope,
      targetIds: d.targetIds,
      validUntil: d.validUntil,
    }));

  return {
    geo,
    categories: state.categories.filter((c) => c.isActive).sort((a, b) => a.sortOrder - b.sortOrder),
    services: activeServices,
    packages: activePackages,
    addons: activeAddons,
    activeDiscounts,
    budgetRanges: buildBudgetRangesForCurrency(currency),
    updatedAt: state.updatedAt,
  };
}
