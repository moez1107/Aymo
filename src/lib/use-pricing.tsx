import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { createSeedPricingState } from "@/lib/pricing-seed";
import {
  buildBudgetRangesForCurrency,
  formatBillingLabel,
  formatMoney,
  formatTierPrice,
  toPublicPricingResponse,
  type DisplayCurrency,
  type GeoResolution,
  type PublicPricingResponse,
} from "@/lib/pricing-types";

const DEFAULT_GEO: GeoResolution = {
  countryCode: "UNKNOWN",
  countryName: "Detecting location…",
  currency: "USDT",
  isPakistan: false,
  verified: false,
  fallbackUsed: true,
  source: "fallback",
  notice: "",
};

const INITIAL_FALLBACK_RESPONSE: PublicPricingResponse = toPublicPricingResponse(
  createSeedPricingState(),
  DEFAULT_GEO,
);

interface PricingContextValue {
  data: PublicPricingResponse;
  loading: boolean;
  error: string | null;
  currency: DisplayCurrency;
  geo: GeoResolution;
  testCountryOverride: string | null;
  setTestCountryOverride: (code: string | null) => void;
  refreshPricing: (overrideCode?: string | null) => Promise<void>;
  formatMoney: (amount: number) => string;
  formatTierPrice: (
    amount: number,
    billingFrequency: PublicPricingResponse["services"][number]["tiers"][number]["billingFrequency"],
    opts?: { isStarting?: boolean; isCustom?: boolean },
  ) => string;
  formatBillingLabel: typeof formatBillingLabel;
}

const PricingContext = createContext<PricingContextValue | null>(null);

/**
 * Global pricing & IP-geolocation provider.
 * Strictly relies on server-side /api/pricing (IP country detection).
 * NEVER reads navigator.language or browser timezone to choose currency.
 */
export function PricingProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<PublicPricingResponse>(INITIAL_FALLBACK_RESPONSE);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [testCountryOverride, setTestCountryOverrideState] = useState<string | null>(null);

  const fetchPricing = useCallback(async (overrideCode?: string | null) => {
    setLoading(true);
    setError(null);
    try {
      const qs = overrideCode ? `?geo_test=${encodeURIComponent(overrideCode)}` : "";
      const res = await fetch(`/api/pricing${qs}`, {
        cache: "no-store",
        headers: { Accept: "application/json" },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as PublicPricingResponse;
      if (json && json.geo && Array.isArray(json.services)) {
        setData(json);
      }
    } catch {
      setError("Could not refresh live pricing. Showing default international USDT catalog.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchPricing(null);
  }, [fetchPricing]);

  const setTestCountryOverride = useCallback(
    (code: string | null) => {
      const normalized = code ? code.trim().toUpperCase() : null;
      setTestCountryOverrideState(normalized);
      void fetchPricing(normalized);
    },
    [fetchPricing],
  );

  const value = useMemo<PricingContextValue>(() => {
    const currency = data.geo.currency;
    return {
      data: {
        ...data,
        budgetRanges: data.budgetRanges?.length ? data.budgetRanges : buildBudgetRangesForCurrency(currency),
      },
      loading,
      error,
      currency,
      geo: data.geo,
      testCountryOverride,
      setTestCountryOverride,
      refreshPricing: fetchPricing,
      formatMoney: (amount: number) => formatMoney(amount, currency),
      formatTierPrice: (amount, freq, opts) => formatTierPrice(amount, currency, freq, opts),
      formatBillingLabel,
    };
  }, [data, loading, error, testCountryOverride, setTestCountryOverride, fetchPricing]);

  return <PricingContext.Provider value={value}>{children}</PricingContext.Provider>;
}

export function usePricing(): PricingContextValue {
  const ctx = useContext(PricingContext);
  if (!ctx) {
    throw new Error("usePricing must be used inside PricingProvider");
  }
  return ctx;
}
