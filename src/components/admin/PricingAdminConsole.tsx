import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  ExternalLink,
  Globe2,
  History,
  Loader2,
  Lock,
  Plus,
  RefreshCw,
  Save,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/legacy-client";
import { usePricing } from "@/lib/use-pricing";
import {
  calculateMarginMetrics,
  calculatePackageValue,
  formatMoney,
  isCompetitorStale,
  type CompetitorRecord,
  type CustomQuoteLineItem,
  type CustomQuoteRequest,
  type GeolocationSettings,
  type PricingAddon,
  type PricingDiscount,
  type PricingPackage,
  type PricingService,
  type PricingServiceTier,
  type PricingStoreState,
} from "@/lib/pricing-types";
import { toast } from "sonner";

type TabKey = "services" | "packages" | "addons" | "discounts" | "competitors" | "geo" | "quotes";

type AdminApiResponse = {
  ok: boolean;
  error?: string;
  needsSetup?: boolean;
  authMode?: "supabase" | "preview";
  actor?: string;
  token?: string;
  data?: Omit<PricingStoreState, "adminPasscodeHash">;
};

export function PricingAdminConsole() {
  const { refreshPricing, setTestCountryOverride, testCountryOverride, geo } = usePricing();
  const [tab, setTab] = useState<TabKey>("services");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [previewToken, setPreviewToken] = useState<string>("");
  const [authNeedsSetup, setAuthNeedsSetup] = useState(false);
  const [authMode, setAuthMode] = useState<"supabase" | "preview">("preview");
  const [authError, setAuthError] = useState<string | null>(null);
  const [passcodeInput, setPasscodeInput] = useState("");
  const [adminData, setAdminData] = useState<Omit<PricingStoreState, "adminPasscodeHash"> | null>(null);

  // Selected editors
  const [editingService, setEditingService] = useState<Partial<PricingService> | null>(null);
  const [editingTier, setEditingTier] = useState<Partial<PricingServiceTier> | null>(null);
  const [editingPkg, setEditingPkg] = useState<Partial<PricingPackage> | null>(null);
  const [editingAddon, setEditingAddon] = useState<Partial<PricingAddon> | null>(null);
  const [editingDiscount, setEditingDiscount] = useState<Partial<PricingDiscount> | null>(null);
  const [editingCompetitor, setEditingCompetitor] = useState<Partial<CompetitorRecord> | null>(null);
  const [competitorFilter, setCompetitorFilter] = useState<string>("all");
  const [geoDraft, setGeoDraft] = useState<GeolocationSettings | null>(null);
  const [selectedQuote, setSelectedQuote] = useState<CustomQuoteRequest | null>(null);
  const [quoteDraftLines, setQuoteDraftLines] = useState<CustomQuoteLineItem[]>([]);
  const [quoteDraftNotes, setQuoteDraftNotes] = useState("");
  const [quoteDraftValid, setQuoteDraftValid] = useState("");
  const [quoteDraftStatus, setQuoteDraftStatus] = useState<CustomQuoteRequest["status"]>("reviewing");

  const getBearerToken = useCallback(async (): Promise<string> => {
    if (previewToken) return previewToken;
    try {
      const { data } = await supabase.auth.getSession();
      if (data.session?.access_token) return data.session.access_token;
    } catch {
      // Unconfigured Supabase client
    }
    return "";
  }, [previewToken]);

  const loadAdmin = useCallback(
    async (explicitToken?: string) => {
      setLoading(true);
      setAuthError(null);
      try {
        const token = explicitToken ?? (await getBearerToken());
        const res = await fetch("/api/pricing/admin", {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          cache: "no-store",
        });
        const json = (await res.json()) as AdminApiResponse;
        if (json.authMode) setAuthMode(json.authMode);
        if (!res.ok || !json.ok || !json.data) {
          setAuthNeedsSetup(Boolean(json.needsSetup));
          setAuthError(json.error || "Admin authentication required");
          setAdminData(null);
          return;
        }
        setAdminData(json.data);
        setGeoDraft(json.data.geoSettings);
        setAuthError(null);
      } catch {
        setAuthError("Could not reach pricing admin API.");
      } finally {
        setLoading(false);
      }
    },
    [getBearerToken],
  );

  useEffect(() => {
    void loadAdmin();
  }, [loadAdmin]);

  const mutate = useCallback(
    async (action: string, payload: Record<string, unknown>, successMsg: string) => {
      setSaving(true);
      try {
        const token = await getBearerToken();
        const res = await fetch("/api/pricing/admin", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ action, payload }),
        });
        const json = (await res.json()) as AdminApiResponse;
        if (!res.ok || !json.ok || !json.data) {
          throw new Error(json.error || "Update failed");
        }
        setAdminData(json.data);
        setGeoDraft(json.data.geoSettings);
        await refreshPricing(testCountryOverride);
        toast.success(successMsg);
        return true;
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Action failed");
        return false;
      } finally {
        setSaving(false);
      }
    },
    [getBearerToken, refreshPricing, testCountryOverride],
  );

  async function handlePreviewAuth(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/pricing/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "authLogin", passcode: passcodeInput }),
      });
      const json = (await res.json()) as AdminApiResponse;
      if (!res.ok || !json.ok || !json.token) {
        throw new Error(json.error || "Authentication failed");
      }
      setPreviewToken(json.token);
      setPasscodeInput("");
      await loadAdmin(json.token);
      toast.success("Signed in to pricing console.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not authenticate");
    } finally {
      setSaving(false);
    }
  }

  const tiersById = useMemo(
    () => new Map((adminData?.tiers ?? []).map((t) => [t.id, t])),
    [adminData?.tiers],
  );

  const filteredCompetitors = useMemo(() => {
    const list = adminData?.competitors ?? [];
    if (competitorFilter === "all") return list;
    if (competitorFilter === "stale") return list.filter((c) => isCompetitorStale(c.lastVerifiedAt));
    return list.filter((c) => c.serviceSlug === competitorFilter || c.market === competitorFilter);
  }, [adminData?.competitors, competitorFilter]);

  if (loading) {
    return (
      <div className="flex min-h-[320px] items-center justify-center">
        <Loader2 className="size-6 animate-spin text-primary" />
      </div>
    );
  }

  if (!adminData) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-border bg-card p-7 shadow-soft">
        <Lock className="size-8 text-primary" />
        <h2 className="mt-3 font-display text-2xl font-extrabold">
          {authMode === "supabase"
            ? "Admin Sign-In Required"
            : authNeedsSetup
              ? "Pricing Admin Setup Required"
              : "Pricing Admin Passcode"}
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {authError ||
            "Verify admin access to manage services, PKR/USDT rates, packages, competitor research, and custom quotes."}
        </p>
        {authMode === "preview" && authNeedsSetup && (
          <p className="mt-3 text-sm text-muted-foreground">
            First-time passcode claiming is disabled. A project administrator must configure the private
            server setting <code>PRICING_ADMIN_PASSCODE</code> before this console can be opened.
          </p>
        )}
        {authMode === "preview" && !authNeedsSetup && (
          <form onSubmit={handlePreviewAuth} className="mt-5 space-y-3">
            <input
              type="password"
              required
              minLength={6}
              value={passcodeInput}
              onChange={(e) => setPasscodeInput(e.target.value)}
              placeholder="Enter admin passcode"
              className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary"
            />
            <Button type="submit" variant="hero" className="w-full" disabled={saving}>
              {saving ? <Loader2 className="size-4 animate-spin" /> : <ShieldCheck className="size-4" />}
              Unlock Pricing Console
            </Button>
          </form>
        )}
      </div>
    );
  }

  const flaggedTiersCount = adminData.tiers.filter((t) => t.requiresApproval).length;
  const staleCompetitorsCount = adminData.competitors.filter((c) => isCompetitorStale(c.lastVerifiedAt)).length;
  const newQuotesCount = adminData.quotes.filter((q) => q.status === "new").length;

  return (
    <div className="space-y-6">
      {/* Header summary */}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-wider text-primary">
            Dynamic Pricing Command Center
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold text-foreground">
            Services, Packages &amp; Market Intelligence
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage PKR (Pakistan) and USDT (International) prices separately. Changes publish immediately to all public pages.
          </p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={() => loadAdmin()}>
          <RefreshCw className="size-4" /> Refresh Data
        </Button>
      </div>

      {/* KPI Strip */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <KpiCard label="Services" value={String(adminData.services.length)} sub={`${adminData.tiers.length} tiers`} />
        <KpiCard label="Packages" value={String(adminData.packages.length)} sub={`${adminData.addons.length} add-ons`} />
        <KpiCard
          label="Flagged for Approval"
          value={String(flaggedTiersCount)}
          sub={flaggedTiersCount > 0 ? "Review margin" : "All approved"}
          tone={flaggedTiersCount > 0 ? "warn" : "ok"}
        />
        <KpiCard
          label="Competitor Records"
          value={String(adminData.competitors.length)}
          sub={staleCompetitorsCount > 0 ? `${staleCompetitorsCount} outdated (>90d)` : "All current"}
        />
        <KpiCard
          label="Custom Quotes"
          value={String(adminData.quotes.length)}
          sub={`${newQuotesCount} new`}
        />
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-border pb-3">
        {(
          [
            { key: "services", label: "Services & Tiers" },
            { key: "packages", label: "Packages & Bundles" },
            { key: "addons", label: "Add-Ons" },
            { key: "discounts", label: "Discounts" },
            { key: "competitors", label: "Competitor Research" },
            { key: "geo", label: "Geolocation & Currency" },
            { key: "quotes", label: `Quotes & History (${newQuotesCount})` },
          ] as { key: TabKey; label: string }[]
        ).map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`rounded-lg px-3.5 py-2 text-xs font-bold transition ${
              tab === t.key
                ? "bg-primary text-primary-foreground"
                : "bg-card text-muted-foreground hover:bg-muted hover:text-foreground border border-border"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ── TAB 1: SERVICES & TIERS ── */}
      {tab === "services" && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-xl font-extrabold">Services &amp; Pricing Tiers</h2>
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  setEditingService({
                    title: "",
                    slug: "",
                    categoryId: adminData.categories[0]?.id ?? "cat-get-customers",
                    billingModel: "one_time",
                    description: "",
                    turnaround: "2–4 weeks",
                    isActive: true,
                    sortOrder: adminData.services.length + 1,
                  })
                }
              >
                <Plus className="size-4" /> New Service
              </Button>
              <Button
                type="button"
                size="sm"
                variant="hero"
                onClick={() =>
                  setEditingTier({
                    serviceId: adminData.services[0]?.id ?? "",
                    name: "",
                    tierLevel: "standard",
                    billingFrequency: "one_time",
                    pkrPrice: 0,
                    pkrBenchmarkPrice: 0,
                    pkrDeliveryCost: 0,
                    pkrOverheadCost: 0,
                    pkrPaymentFeePct: 2.5,
                    pkrMinPrice: 0,
                    usdtPrice: 0,
                    usdtBenchmarkPrice: 0,
                    usdtDeliveryCost: 0,
                    usdtOverheadCost: 0,
                    usdtPaymentFeePct: 1.5,
                    usdtMinPrice: 0,
                    features: [],
                    deliverables: [],
                    priceVisible: true,
                    isActive: true,
                    sortOrder: 1,
                  })
                }
              >
                <Plus className="size-4" /> New Tier
              </Button>
            </div>
          </div>

          {adminData.services.map((svc) => {
            const svcTiers = adminData.tiers
              .filter((t) => t.serviceId === svc.id)
              .sort((a, b) => a.sortOrder - b.sortOrder);
            return (
              <div key={svc.id} className="rounded-xl border border-border bg-card p-5 shadow-soft">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border/60 pb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-display text-lg font-extrabold">{svc.title}</h3>
                      {!svc.isActive && (
                        <span className="rounded bg-muted px-2 py-0.5 text-[10px] font-bold uppercase text-muted-foreground">
                          Inactive
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      /{svc.slug} · {svc.billingModel} · {svc.turnaround}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button type="button" size="sm" variant="outline" onClick={() => setEditingService(svc)}>
                      Edit Service
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="text-destructive"
                      onClick={() => mutate("deleteService", { id: svc.id }, "Service deleted.")}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </div>

                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[780px] text-left text-xs">
                    <thead>
                      <tr className="border-b border-border text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                        <th className="py-2 pr-3">Tier</th>
                        <th className="py-2 px-3 text-right">PKR Price</th>
                        <th className="py-2 px-3 text-right">PKR Bench</th>
                        <th className="py-2 px-3 text-right">PKR Margin</th>
                        <th className="py-2 px-3 text-right">USDT Price</th>
                        <th className="py-2 px-3 text-right">USDT Bench</th>
                        <th className="py-2 px-3 text-right">USDT Margin</th>
                        <th className="py-2 px-3">Status</th>
                        <th className="py-2 pl-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/50">
                      {svcTiers.map((tier) => {
                        const pk = calculateMarginMetrics({
                          sellingPrice: tier.pkrPrice,
                          benchmarkPrice: tier.pkrBenchmarkPrice,
                          deliveryCost: tier.pkrDeliveryCost,
                          overheadCost: tier.pkrOverheadCost,
                          paymentFeePct: tier.pkrPaymentFeePct,
                        });
                        const intl = calculateMarginMetrics({
                          sellingPrice: tier.usdtPrice,
                          benchmarkPrice: tier.usdtBenchmarkPrice,
                          deliveryCost: tier.usdtDeliveryCost,
                          overheadCost: tier.usdtOverheadCost,
                          paymentFeePct: tier.usdtPaymentFeePct,
                        });
                        return (
                          <tr key={tier.id} className="hover:bg-muted/30">
                            <td className="py-2.5 pr-3">
                              <span className="font-semibold text-foreground">{tier.name}</span>
                              <span className="block text-[10px] text-muted-foreground">
                                {tier.billingFrequency}
                                {tier.isPopular ? " · Popular" : ""}
                                {tier.isCustomQuote ? " · Custom" : ""}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 text-right font-bold">{formatMoney(tier.pkrPrice, "PKR")}</td>
                            <td className="py-2.5 px-3 text-right text-muted-foreground">
                              {formatMoney(tier.pkrBenchmarkPrice, "PKR")}
                            </td>
                            <td className={`py-2.5 px-3 text-right font-semibold ${pk.marginPct < 25 ? "text-amber-600" : "text-emerald-700"}`}>
                              {pk.marginPct.toFixed(1)}%
                            </td>
                            <td className="py-2.5 px-3 text-right font-bold">{formatMoney(tier.usdtPrice, "USDT")}</td>
                            <td className="py-2.5 px-3 text-right text-muted-foreground">
                              {formatMoney(tier.usdtBenchmarkPrice, "USDT")}
                            </td>
                            <td className={`py-2.5 px-3 text-right font-semibold ${intl.marginPct < 25 ? "text-amber-600" : "text-emerald-700"}`}>
                              {intl.marginPct.toFixed(1)}%
                            </td>
                            <td className="py-2.5 px-3">
                              {tier.requiresApproval ? (
                                <button
                                  type="button"
                                  onClick={() => mutate("approveTierPrice", { id: tier.id }, "Tier price approved.")}
                                  className="inline-flex items-center gap-1 rounded bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-800 hover:bg-amber-500/25"
                                >
                                  <AlertTriangle className="size-3" /> Approve
                                </button>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700">
                                  <CheckCircle2 className="size-3" /> {tier.isActive ? "Live" : "Hidden"}
                                </span>
                              )}
                            </td>
                            <td className="py-2.5 pl-3 text-right whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => setEditingTier(tier)}
                                className="mr-2 font-bold text-primary hover:underline"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => mutate("deleteTier", { id: tier.id }, "Tier deleted.")}
                                className="text-destructive hover:underline"
                              >
                                Delete
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}

          {editingService && (
            <ServiceEditorModal
              service={editingService}
              categories={adminData.categories}
              saving={saving}
              onClose={() => setEditingService(null)}
              onSave={async (draft) => {
                const ok = await mutate("upsertService", draft, "Service saved.");
                if (ok) setEditingService(null);
              }}
            />
          )}

          {editingTier && (
            <TierEditorModal
              tier={editingTier}
              services={adminData.services}
              saving={saving}
              onClose={() => setEditingTier(null)}
              onSave={async (draft) => {
                const ok = await mutate("upsertTier", draft, "Tier pricing updated and logged.");
                if (ok) setEditingTier(null);
              }}
            />
          )}
        </div>
      )}

      {/* ── TAB 2: PACKAGES ── */}
      {tab === "packages" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-extrabold">Packages &amp; Bundles</h2>
            <Button
              type="button"
              variant="hero"
              size="sm"
              onClick={() =>
                setEditingPkg({
                  name: "",
                  slug: "",
                  tierLevel: "standard",
                  billingFrequency: "one_time",
                  tagline: "",
                  idealCustomer: "",
                  description: "",
                  durationLabel: "",
                  deliveryTimeline: "3–5 weeks",
                  supportPeriod: "60 days support",
                  includedTierIds: [],
                  includedServiceLabels: [],
                  includedFeatures: [],
                  excludedFeatures: [],
                  monthlyLimits: [],
                  pkrPrice: 0,
                  pkrDeliveryCost: 0,
                  usdtPrice: 0,
                  usdtDeliveryCost: 0,
                  isPopular: false,
                  isCustomQuote: false,
                  isActive: true,
                  sortOrder: adminData.packages.length + 1,
                })
              }
            >
              <Plus className="size-4" /> Create Package
            </Button>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            {adminData.packages.map((pkg) => {
              const pkCalc = calculatePackageValue(pkg, tiersById, "PKR");
              const usCalc = calculatePackageValue(pkg, tiersById, "USDT");
              return (
                <div key={pkg.id} className="rounded-xl border border-border bg-card p-5 shadow-soft">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-lg font-extrabold">{pkg.name}</h3>
                      <p className="text-xs text-muted-foreground">
                        /{pkg.slug} · {pkg.billingFrequency} · {pkg.isActive ? "Live" : "Draft"}
                        {pkg.isPopular ? " · Popular" : ""}
                      </p>
                    </div>
                    <div className="flex gap-1.5">
                      <Button type="button" size="sm" variant="outline" onClick={() => setEditingPkg(pkg)}>
                        Edit
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="outline"
                        aria-label="Duplicate package"
                        onClick={() => mutate("duplicatePackage", { id: pkg.id }, "Package duplicated.")}
                      >
                        <Copy className="size-3.5" />
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="text-destructive"
                        aria-label="Delete package"
                        onClick={() => mutate("deletePackage", { id: pkg.id }, "Package deleted.")}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </div>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2 text-xs">
                    <div className="rounded-lg border border-border/70 bg-background p-3">
                      <p className="font-bold text-foreground">Pakistan (PKR)</p>
                      <p className="mt-1 font-display text-base font-extrabold">
                        {pkg.isCustomQuote ? "Custom" : formatMoney(pkCalc.bundlePrice, "PKR")}
                      </p>
                      {!pkg.isCustomQuote && (
                        <p className="mt-0.5 text-muted-foreground">
                          Value {formatMoney(pkCalc.individualValue, "PKR")} · Save{" "}
                          <span className="font-semibold text-emerald-700">
                            {formatMoney(pkCalc.genuineSavings, "PKR")} ({pkCalc.genuineSavingsPct.toFixed(1)}%)
                          </span>{" "}
                          · Margin {pkCalc.marginPct.toFixed(1)}%
                        </p>
                      )}
                    </div>
                    <div className="rounded-lg border border-border/70 bg-background p-3">
                      <p className="font-bold text-foreground">International (USDT)</p>
                      <p className="mt-1 font-display text-base font-extrabold">
                        {pkg.isCustomQuote ? "Custom" : formatMoney(usCalc.bundlePrice, "USDT")}
                      </p>
                      {!pkg.isCustomQuote && (
                        <p className="mt-0.5 text-muted-foreground">
                          Value {formatMoney(usCalc.individualValue, "USDT")} · Save{" "}
                          <span className="font-semibold text-emerald-700">
                            {formatMoney(usCalc.genuineSavings, "USDT")} ({usCalc.genuineSavingsPct.toFixed(1)}%)
                          </span>{" "}
                          · Margin {usCalc.marginPct.toFixed(1)}%
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {editingPkg && (
            <PackageEditorModal
              pkg={editingPkg}
              tiers={adminData.tiers}
              services={adminData.services}
              saving={saving}
              onClose={() => setEditingPkg(null)}
              onSave={async (draft) => {
                const ok = await mutate("upsertPackage", draft, "Package saved.");
                if (ok) setEditingPkg(null);
              }}
            />
          )}
        </div>
      )}

      {/* ── TAB 3: ADD-ONS ── */}
      {tab === "addons" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-extrabold">Optional Add-Ons</h2>
            <Button
              type="button"
              variant="hero"
              size="sm"
              onClick={() =>
                setEditingAddon({
                  name: "",
                  slug: "",
                  description: "",
                  billingFrequency: "one_time",
                  unitLabel: "one-time",
                  pkrPrice: 0,
                  pkrDeliveryCost: 0,
                  usdtPrice: 0,
                  usdtDeliveryCost: 0,
                  compatibleServiceSlugs: [],
                  isActive: true,
                })
              }
            >
              <Plus className="size-4" /> New Add-On
            </Button>
          </div>

          <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-soft">
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead>
                <tr className="border-b border-border bg-muted/50 text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                  <th className="px-4 py-3">Add-On</th>
                  <th className="px-4 py-3">Billing</th>
                  <th className="px-4 py-3 text-right">PKR Price</th>
                  <th className="px-4 py-3 text-right">USDT Price</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {adminData.addons.map((a) => (
                  <tr key={a.id}>
                    <td className="px-4 py-3 font-semibold text-foreground">{a.name}</td>
                    <td className="px-4 py-3 text-muted-foreground">{a.unitLabel}</td>
                    <td className="px-4 py-3 text-right font-bold">{formatMoney(a.pkrPrice, "PKR")}</td>
                    <td className="px-4 py-3 text-right font-bold">{formatMoney(a.usdtPrice, "USDT")}</td>
                    <td className="px-4 py-3">{a.isActive ? "Active" : "Hidden"}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setEditingAddon(a)}
                        className="mr-3 font-bold text-primary hover:underline"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => mutate("deleteAddon", { id: a.id }, "Add-on deleted.")}
                        className="text-destructive hover:underline"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {editingAddon && (
            <AddonEditorModal
              addon={editingAddon}
              saving={saving}
              onClose={() => setEditingAddon(null)}
              onSave={async (draft) => {
                const ok = await mutate("upsertAddon", draft, "Add-on saved.");
                if (ok) setEditingAddon(null);
              }}
            />
          )}
        </div>
      )}

      {/* ── TAB 4: DISCOUNTS ── */}
      {tab === "discounts" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-extrabold">Genuine Promotions &amp; Discounts</h2>
            <Button
              type="button"
              variant="hero"
              size="sm"
              onClick={() =>
                setEditingDiscount({
                  code: "",
                  name: "",
                  description: "",
                  discountType: "percentage",
                  valuePkr: 0,
                  valueUsdt: 0,
                  scope: "package",
                  targetIds: [],
                  validFrom: "",
                  validUntil: "",
                  isActive: false,
                })
              }
            >
              <Plus className="size-4" /> New Promotion
            </Button>
          </div>
          <div className="grid gap-3">
            {adminData.discounts.map((d) => (
              <div key={d.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4">
                <div>
                  <p className="font-display font-extrabold">
                    {d.name} {d.code ? <span className="font-mono text-xs text-primary">({d.code})</span> : null}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {d.discountType === "percentage"
                      ? `${d.valuePkr}% PK / ${d.valueUsdt}% Intl`
                      : `${formatMoney(d.valuePkr, "PKR")} / ${formatMoney(d.valueUsdt, "USDT")}`}{" "}
                    · Scope: {d.scope} · {d.isActive ? "Active" : "Draft (Inactive)"}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button type="button" size="sm" variant="outline" onClick={() => setEditingDiscount(d)}>
                    Edit
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="text-destructive"
                    onClick={() => mutate("deleteDiscount", { id: d.id }, "Promotion deleted.")}
                  >
                    Delete
                  </Button>
                </div>
              </div>
            ))}
          </div>
          {editingDiscount && (
            <DiscountEditorModal
              discount={editingDiscount}
              saving={saving}
              onClose={() => setEditingDiscount(null)}
              onSave={async (draft) => {
                const ok = await mutate("upsertDiscount", draft, "Promotion saved.");
                if (ok) setEditingDiscount(null);
              }}
            />
          )}
        </div>
      )}

      {/* ── TAB 5: COMPETITOR RESEARCH ── */}
      {tab === "competitors" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-extrabold">Verified Competitor Price Research</h2>
              <p className="text-xs text-muted-foreground">
                Real published market records ({adminData.competitors.length} total). Public prices never change automatically without Admin approval.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <select
                value={competitorFilter}
                onChange={(e) => setCompetitorFilter(e.target.value)}
                className="rounded-lg border border-border bg-card px-3 py-1.5 text-xs"
              >
                <option value="all">All Markets &amp; Services</option>
                <option value="PK">Pakistan (PK)</option>
                <option value="US">USA</option>
                <option value="UK">UK</option>
                <option value="UAE">UAE</option>
                <option value="stale">Outdated (&gt;90 days)</option>
                {adminData.services.map((s) => (
                  <option key={s.slug} value={s.slug}>
                    Service: {s.title}
                  </option>
                ))}
              </select>
              <Button
                type="button"
                variant="hero"
                size="sm"
                onClick={() =>
                  setEditingCompetitor({
                    competitorName: "",
                    websiteUrl: "https://",
                    sourceUrl: "https://",
                    country: "Pakistan",
                    market: "PK",
                    serviceSlug: adminData.services[0]?.slug ?? "web-development",
                    serviceLabel: "",
                    currency: "PKR",
                    billingType: "one_time",
                    priceClassification: "verified_published",
                    includedFeatures: "",
                    researchNotes: "",
                  })
                }
              >
                <Plus className="size-4" /> Add Record
              </Button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-soft">
            <table className="w-full min-w-[920px] text-left text-xs">
              <thead>
                <tr className="border-b border-border bg-muted/50 text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                  <th className="px-3 py-3">Competitor</th>
                  <th className="px-3 py-3">Market</th>
                  <th className="px-3 py-3">Service</th>
                  <th className="px-3 py-3">Published Price</th>
                  <th className="px-3 py-3">Classification</th>
                  <th className="px-3 py-3">Verified</th>
                  <th className="px-3 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {filteredCompetitors.map((c) => {
                  const stale = isCompetitorStale(c.lastVerifiedAt);
                  const priceStr =
                    c.publishedPrice === null
                      ? "Unavailable"
                      : c.publishedPriceMax && c.publishedPriceMax > c.publishedPrice
                        ? `${c.currency} ${c.publishedPrice.toLocaleString()}–${c.publishedPriceMax.toLocaleString()}`
                        : `${c.currency} ${c.publishedPrice.toLocaleString()}`;
                  return (
                    <tr key={c.id} className="hover:bg-muted/30">
                      <td className="px-3 py-3">
                        <a
                          href={c.sourceUrl || c.websiteUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-bold text-foreground hover:text-primary"
                        >
                          {c.competitorName} <ExternalLink className="size-3" />
                        </a>
                        <p className="mt-0.5 line-clamp-1 max-w-xs text-[10px] text-muted-foreground">
                          {c.includedFeatures}
                        </p>
                      </td>
                      <td className="px-3 py-3 font-semibold">{c.market}</td>
                      <td className="px-3 py-3">
                        <span className="font-medium text-foreground">{c.serviceLabel}</span>
                        <span className="block text-[10px] text-muted-foreground">{c.serviceSlug}</span>
                      </td>
                      <td className="px-3 py-3 font-bold">
                        {priceStr}
                        <span className="block text-[10px] font-normal text-muted-foreground">{c.billingType}</span>
                      </td>
                      <td className="px-3 py-3 text-[11px]">{c.priceClassification.replaceAll("_", " ")}</td>
                      <td className={`px-3 py-3 text-[11px] font-semibold ${stale ? "text-amber-700" : "text-emerald-700"}`}>
                        {c.lastVerifiedAt}
                        {stale && <span className="block text-[10px]">Re-verify</span>}
                      </td>
                      <td className="px-3 py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => mutate("markCompetitorVerified", { id: c.id }, "Marked verified today.")}
                          className="mr-2 font-semibold text-emerald-700 hover:underline"
                        >
                          Verify
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingCompetitor(c)}
                          className="mr-2 font-semibold text-primary hover:underline"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => mutate("deleteCompetitor", { id: c.id }, "Record deleted.")}
                          className="text-destructive hover:underline"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {editingCompetitor && (
            <CompetitorEditorModal
              record={editingCompetitor}
              services={adminData.services}
              saving={saving}
              onClose={() => setEditingCompetitor(null)}
              onSave={async (draft) => {
                const ok = await mutate("upsertCompetitor", draft, "Competitor record saved.");
                if (ok) setEditingCompetitor(null);
              }}
            />
          )}
        </div>
      )}

      {/* ── TAB 6: GEOLOCATION & CURRENCY ── */}
      {tab === "geo" && geoDraft && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-border bg-card p-6 shadow-soft space-y-4">
            <div className="flex items-center gap-2">
              <Globe2 className="size-5 text-primary" />
              <h2 className="font-display text-xl font-extrabold">IP Geolocation Rules</h2>
            </div>
            <p className="text-xs text-muted-foreground">
              Currency is determined strictly by server-side IP geolocation (never browser language or timezone). Raw visitor IPs are never stored.
            </p>

            <label className="flex items-center gap-2 text-sm font-semibold">
              <input
                type="checkbox"
                checked={geoDraft.autoDetectEnabled}
                onChange={(e) => setGeoDraft({ ...geoDraft, autoDetectEnabled: e.target.checked })}
                className="accent-primary"
              />
              Enable automatic IP-based country detection
            </label>

            <div className="grid gap-3 sm:grid-cols-2 text-sm">
              <div className="rounded-lg border border-border bg-background p-3">
                <span className="text-xs font-bold uppercase text-muted-foreground">Pakistan Rule</span>
                <p className="mt-1 font-display text-lg font-extrabold text-emerald-700">PK → PKR (Rs.)</p>
              </div>
              <div className="rounded-lg border border-border bg-background p-3">
                <span className="text-xs font-bold uppercase text-muted-foreground">International Rule</span>
                <p className="mt-1 font-display text-lg font-extrabold text-primary">All Non-PK → USDT</p>
              </div>
            </div>

            <label className="block text-sm">
              <span className="font-semibold">Fallback currency (if IP lookup fails)</span>
              <select
                value={geoDraft.fallbackCurrency}
                onChange={(e) =>
                  setGeoDraft({ ...geoDraft, fallbackCurrency: e.target.value === "PKR" ? "PKR" : "USDT" })
                }
                className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              >
                <option value="USDT">USDT (Recommended International Fallback)</option>
                <option value="PKR">PKR</option>
              </select>
            </label>

            <label className="block text-sm">
              <span className="font-semibold">Fallback notice shown to visitor</span>
              <textarea
                rows={2}
                value={geoDraft.fallbackNotice}
                onChange={(e) => setGeoDraft({ ...geoDraft, fallbackNotice: e.target.value })}
                className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              />
            </label>

            <label className="flex items-center gap-2 text-sm font-semibold">
              <input
                type="checkbox"
                checked={geoDraft.allowAdminTestOverride}
                onChange={(e) => setGeoDraft({ ...geoDraft, allowAdminTestOverride: e.target.checked })}
                className="accent-primary"
              />
              Allow temporary test country overrides (testing only)
            </label>

            <Button
              type="button"
              variant="hero"
              disabled={saving}
              onClick={() => mutate("updateGeoSettings", { ...geoDraft }, "Geolocation policy updated.")}
            >
              <Save className="size-4" /> Save Geolocation Policy
            </Button>
          </div>

          <div className="space-y-6">
            <div className="rounded-xl border border-border bg-card p-6 shadow-soft space-y-4">
              <h2 className="font-display text-xl font-extrabold">Country Scenario Tester</h2>
              <p className="text-xs text-muted-foreground">
                Preview exact live pricing currency for any region without affecting regular visitors. Current view:{" "}
                <strong className="text-foreground">
                  {geo.countryCode} → {geo.currency} ({geo.source})
                </strong>
              </p>
              <div className="flex flex-wrap gap-2">
                {[
                  { code: "PK", label: "Pakistan (PK → PKR)" },
                  { code: "US", label: "USA (US → USDT)" },
                  { code: "GB", label: "UK (GB → USDT)" },
                  { code: "AE", label: "UAE (AE → USDT)" },
                  { code: "DE", label: "Germany (DE → USDT)" },
                  { code: "FAIL", label: "Simulate IP Failure" },
                ].map((sc) => (
                  <Button
                    key={sc.code}
                    type="button"
                    size="sm"
                    variant={testCountryOverride === sc.code ? "default" : "outline"}
                    onClick={() => setTestCountryOverride(sc.code)}
                  >
                    {sc.label}
                  </Button>
                ))}
                <Button type="button" size="sm" variant="ghost" onClick={() => setTestCountryOverride(null)}>
                  Reset Auto
                </Button>
              </div>
            </div>

            <div className="rounded-xl border border-border bg-card p-6 shadow-soft">
              <h2 className="font-display text-lg font-extrabold">Anonymized Visitor Country Stats</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Aggregate country counts only — zero precise IP addresses stored.
              </p>
              {adminData.geoStats.length === 0 ? (
                <p className="mt-4 text-xs text-muted-foreground">No anonymized geo visits recorded yet.</p>
              ) : (
                <table className="mt-4 w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-border text-[10px] font-bold uppercase text-muted-foreground">
                      <th className="py-2">Date</th>
                      <th className="py-2">Country</th>
                      <th className="py-2">Currency</th>
                      <th className="py-2 text-right">Visits</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50">
                    {adminData.geoStats.slice(0, 20).map((s) => (
                      <tr key={`${s.statDate}-${s.countryCode}-${s.currencyServed}`}>
                        <td className="py-2">{s.statDate}</td>
                        <td className="py-2 font-semibold">{s.countryCode}</td>
                        <td className="py-2">{s.currencyServed}</td>
                        <td className="py-2 text-right font-bold">{s.visitCount}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── TAB 7: QUOTES & HISTORY ── */}
      {tab === "quotes" && (
        <div className="space-y-6">
          <div className="rounded-xl border border-border bg-card p-5 shadow-soft">
            <h2 className="font-display text-xl font-extrabold">Custom Quote Requests</h2>
            {adminData.quotes.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">
                No custom quote requests yet. Requests submitted via /pricing or /packages appear here automatically.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {adminData.quotes.map((q) => (
                  <div
                    key={q.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-background p-4 text-xs"
                  >
                    <div>
                      <p className="font-display text-sm font-extrabold">
                        {q.name} ({q.company || q.email})
                      </p>
                      <p className="text-muted-foreground">
                        {q.id} · {q.countryCode} / <strong>{q.currency}</strong> ·{" "}
                        {q.packageId || q.serviceSlug || "Custom"} · Status:{" "}
                        <strong className="uppercase text-foreground">{q.status}</strong>
                      </p>
                      {q.estimatedSubtotal ? (
                        <p className="mt-0.5 text-primary font-semibold">
                          Indicative estimate: {formatMoney(q.estimatedSubtotal, q.currency)}
                        </p>
                      ) : null}
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setSelectedQuote(q);
                        setQuoteDraftLines(
                          q.adminLineItems.length > 0
                            ? q.adminLineItems
                            : [
                                {
                                  label: q.packageId || q.serviceSlug || "Custom scope",
                                  quantity: 1,
                                  unitPrice: q.estimatedSubtotal ?? 0,
                                  billingFrequency: "one_time",
                                },
                              ],
                        );
                        setQuoteDraftNotes(q.adminNotes);
                        setQuoteDraftValid(q.adminValidUntil || "");
                        setQuoteDraftStatus(q.status);
                      }}
                    >
                      Prepare Quote
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {selectedQuote && (
            <div className="rounded-xl border border-primary/30 bg-card p-6 shadow-soft space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-extrabold">
                  Quote Builder — {selectedQuote.name} ({selectedQuote.currency})
                </h3>
                <button type="button" onClick={() => setSelectedQuote(null)} className="text-xs text-muted-foreground hover:text-foreground">
                  Close
                </button>
              </div>
              <p className="text-xs text-muted-foreground">{selectedQuote.projectDetails}</p>
              <div className="space-y-2">
                {quoteDraftLines.map((line, i) => (
                  <div key={i} className="grid gap-2 sm:grid-cols-[1fr_90px_130px_auto]">
                    <input
                      value={line.label}
                      onChange={(e) => {
                        const copy = [...quoteDraftLines];
                        copy[i] = { ...line, label: e.target.value };
                        setQuoteDraftLines(copy);
                      }}
                      className="rounded border border-border bg-background px-2.5 py-1.5 text-xs"
                      placeholder="Line item"
                    />
                    <input
                      type="number"
                      min={1}
                      value={line.quantity}
                      onChange={(e) => {
                        const copy = [...quoteDraftLines];
                        copy[i] = { ...line, quantity: Number(e.target.value) || 1 };
                        setQuoteDraftLines(copy);
                      }}
                      className="rounded border border-border bg-background px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="number"
                      min={0}
                      value={line.unitPrice}
                      onChange={(e) => {
                        const copy = [...quoteDraftLines];
                        copy[i] = { ...line, unitPrice: Number(e.target.value) || 0 };
                        setQuoteDraftLines(copy);
                      }}
                      className="rounded border border-border bg-background px-2.5 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => setQuoteDraftLines(quoteDraftLines.filter((_, idx) => idx !== i))}
                      className="px-2 text-xs text-destructive"
                    >
                      Remove
                    </button>
                  </div>
                ))}
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setQuoteDraftLines([
                      ...quoteDraftLines,
                      { label: "", quantity: 1, unitPrice: 0, billingFrequency: "one_time" },
                    ])
                  }
                >
                  + Add Line Item
                </Button>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 text-xs">
                <label className="block">
                  <span className="font-semibold">Status</span>
                  <select
                    value={quoteDraftStatus}
                    onChange={(e) => setQuoteDraftStatus(e.target.value as CustomQuoteRequest["status"])}
                    className="mt-1 w-full rounded border border-border bg-background px-2.5 py-2"
                  >
                    <option value="new">New</option>
                    <option value="reviewing">Reviewing</option>
                    <option value="quoted">Quoted</option>
                    <option value="accepted">Accepted</option>
                    <option value="declined">Declined</option>
                  </select>
                </label>
                <label className="block">
                  <span className="font-semibold">Valid until</span>
                  <input
                    type="date"
                    value={quoteDraftValid}
                    onChange={(e) => setQuoteDraftValid(e.target.value)}
                    className="mt-1 w-full rounded border border-border bg-background px-2.5 py-2"
                  />
                </label>
              </div>
              <textarea
                rows={3}
                value={quoteDraftNotes}
                onChange={(e) => setQuoteDraftNotes(e.target.value)}
                placeholder="Payment milestones, scope conditions, delivery notes…"
                className="w-full rounded border border-border bg-background px-3 py-2 text-xs"
              />
              <Button
                type="button"
                variant="hero"
                size="sm"
                disabled={saving}
                onClick={async () => {
                  const ok = await mutate(
                    "updateQuote",
                    {
                      id: selectedQuote.id,
                      status: quoteDraftStatus,
                      adminLineItems: quoteDraftLines,
                      adminValidUntil: quoteDraftValid,
                      adminNotes: quoteDraftNotes,
                    },
                    "Custom quotation saved.",
                  );
                  if (ok) setSelectedQuote(null);
                }}
              >
                Save Quotation
              </Button>
            </div>
          )}

          {/* Pricing History Audit Log */}
          <div className="rounded-xl border border-border bg-card p-5 shadow-soft">
            <div className="flex items-center gap-2">
              <History className="size-4 text-primary" />
              <h2 className="font-display text-lg font-extrabold">Immutable Pricing History</h2>
            </div>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-xs">
                <thead>
                  <tr className="border-b border-border text-[10px] font-bold uppercase text-muted-foreground">
                    <th className="py-2">Timestamp</th>
                    <th className="py-2">Entity</th>
                    <th className="py-2">Change / Reason</th>
                    <th className="py-2">Approved By</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {adminData.history.slice(0, 30).map((h) => (
                    <tr key={h.id}>
                      <td className="py-2 text-muted-foreground">{new Date(h.createdAt).toLocaleString()}</td>
                      <td className="py-2 font-semibold">
                        {h.entityName}{" "}
                        <span className="text-[10px] font-normal text-muted-foreground">({h.entityType})</span>
                      </td>
                      <td className="py-2 text-muted-foreground">{h.reason}</td>
                      <td className="py-2 font-medium">{h.approvedBy}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function KpiCard({
  label,
  value,
  sub,
  tone = "neutral",
}: {
  label: string;
  value: string;
  sub: string;
  tone?: "neutral" | "warn" | "ok";
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-4 shadow-soft">
      <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">{label}</p>
      <p
        className={`mt-1 font-display text-2xl font-extrabold ${
          tone === "warn" ? "text-amber-600" : tone === "ok" ? "text-emerald-700" : "text-foreground"
        }`}
      >
        {value}
      </p>
      <p className="mt-0.5 text-xs text-muted-foreground">{sub}</p>
    </div>
  );
}

function ModalShell({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-espresso/50 p-4 backdrop-blur-sm" onClick={onClose}>
      <div
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between border-b border-border pb-3">
          <h3 className="font-display text-xl font-extrabold">{title}</h3>
          <button type="button" onClick={onClose} className="text-xs font-bold text-muted-foreground hover:text-foreground">
            Close
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function ServiceEditorModal({
  service,
  categories,
  saving,
  onClose,
  onSave,
}: {
  service: Partial<PricingService>;
  categories: PricingStoreState["categories"];
  saving: boolean;
  onClose: () => void;
  onSave: (draft: Record<string, unknown>) => Promise<void>;
}) {
  const [draft, setDraft] = useState(service);
  return (
    <ModalShell title={service.id ? "Edit Service" : "Create Service"} onClose={onClose}>
      <form
        className="space-y-3 text-xs"
        onSubmit={(e) => {
          e.preventDefault();
          void onSave({ ...draft });
        }}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="font-semibold">Service title *</span>
            <input
              required
              value={draft.title ?? ""}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              className="mt-1 w-full rounded border border-border bg-background px-3 py-2"
            />
          </label>
          <label className="block">
            <span className="font-semibold">Slug</span>
            <input
              value={draft.slug ?? ""}
              onChange={(e) => setDraft({ ...draft, slug: e.target.value })}
              className="mt-1 w-full rounded border border-border bg-background px-3 py-2"
            />
          </label>
          <label className="block">
            <span className="font-semibold">Category</span>
            <select
              value={draft.categoryId ?? categories[0]?.id ?? ""}
              onChange={(e) => setDraft({ ...draft, categoryId: e.target.value })}
              className="mt-1 w-full rounded border border-border bg-background px-3 py-2"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="font-semibold">Billing model</span>
            <select
              value={draft.billingModel ?? "one_time"}
              onChange={(e) => setDraft({ ...draft, billingModel: e.target.value as PricingService["billingModel"] })}
              className="mt-1 w-full rounded border border-border bg-background px-3 py-2"
            >
              <option value="one_time">One-time project</option>
              <option value="monthly">Monthly retainer</option>
              <option value="hybrid">Hybrid</option>
            </select>
          </label>
        </div>
        <label className="block">
          <span className="font-semibold">Description</span>
          <textarea
            rows={3}
            value={draft.description ?? ""}
            onChange={(e) => setDraft({ ...draft, description: e.target.value })}
            className="mt-1 w-full rounded border border-border bg-background px-3 py-2"
          />
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="font-semibold">Turnaround</span>
            <input
              value={draft.turnaround ?? ""}
              onChange={(e) => setDraft({ ...draft, turnaround: e.target.value })}
              className="mt-1 w-full rounded border border-border bg-background px-3 py-2"
            />
          </label>
          <label className="block">
            <span className="font-semibold">Display order</span>
            <input
              type="number"
              value={draft.sortOrder ?? 1}
              onChange={(e) => setDraft({ ...draft, sortOrder: Number(e.target.value) })}
              className="mt-1 w-full rounded border border-border bg-background px-3 py-2"
            />
          </label>
        </div>
        <label className="flex items-center gap-2 font-semibold">
          <input
            type="checkbox"
            checked={draft.isActive !== false}
            onChange={(e) => setDraft({ ...draft, isActive: e.target.checked })}
          />
          Active &amp; visible on public site
        </label>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" size="sm" onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="hero" size="sm" disabled={saving}>Save Service</Button>
        </div>
      </form>
    </ModalShell>
  );
}

function TierEditorModal({
  tier,
  services,
  saving,
  onClose,
  onSave,
}: {
  tier: Partial<PricingServiceTier>;
  services: PricingService[];
  saving: boolean;
  onClose: () => void;
  onSave: (draft: Record<string, unknown>) => Promise<void>;
}) {
  const [draft, setDraft] = useState(tier);
  const [featuresText, setFeaturesText] = useState((tier.features ?? []).join("\n"));
  const [deliverablesText, setDeliverablesText] = useState((tier.deliverables ?? []).join("\n"));
  const [reason, setReason] = useState("");

  const pkMetrics = calculateMarginMetrics({
    sellingPrice: Number(draft.pkrPrice ?? 0),
    benchmarkPrice: Number(draft.pkrBenchmarkPrice ?? 0),
    deliveryCost: Number(draft.pkrDeliveryCost ?? 0),
    overheadCost: Number(draft.pkrOverheadCost ?? 0),
    paymentFeePct: Number(draft.pkrPaymentFeePct ?? 2.5),
  });
  const usMetrics = calculateMarginMetrics({
    sellingPrice: Number(draft.usdtPrice ?? 0),
    benchmarkPrice: Number(draft.usdtBenchmarkPrice ?? 0),
    deliveryCost: Number(draft.usdtDeliveryCost ?? 0),
    overheadCost: Number(draft.usdtOverheadCost ?? 0),
    paymentFeePct: Number(draft.usdtPaymentFeePct ?? 1.5),
  });

  return (
    <ModalShell title={tier.id ? `Edit Tier: ${tier.name}` : "Create Pricing Tier"} onClose={onClose}>
      <form
        className="space-y-4 text-xs"
        onSubmit={(e) => {
          e.preventDefault();
          void onSave({
            ...draft,
            features: featuresText.split("\n").map((s) => s.trim()).filter(Boolean),
            deliverables: deliverablesText.split("\n").map((s) => s.trim()).filter(Boolean),
            reason,
          });
        }}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="font-semibold">Service *</span>
            <select
              value={draft.serviceId ?? ""}
              onChange={(e) => setDraft({ ...draft, serviceId: e.target.value })}
              className="mt-1 w-full rounded border border-border bg-background px-3 py-2"
            >
              {services.map((s) => (
                <option key={s.id} value={s.id}>{s.title}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="font-semibold">Tier name *</span>
            <input
              required
              value={draft.name ?? ""}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              className="mt-1 w-full rounded border border-border bg-background px-3 py-2"
            />
          </label>
          <label className="block">
            <span className="font-semibold">Billing frequency</span>
            <select
              value={draft.billingFrequency ?? "one_time"}
              onChange={(e) => setDraft({ ...draft, billingFrequency: e.target.value as PricingServiceTier["billingFrequency"] })}
              className="mt-1 w-full rounded border border-border bg-background px-3 py-2"
            >
              <option value="one_time">One-time</option>
              <option value="monthly">Monthly</option>
              <option value="quarterly">Quarterly</option>
              <option value="annual">Annual</option>
              <option value="custom">Custom quote</option>
            </select>
          </label>
          <label className="block">
            <span className="font-semibold">Delivery timeline</span>
            <input
              value={draft.deliveryTimeline ?? ""}
              onChange={(e) => setDraft({ ...draft, deliveryTimeline: e.target.value })}
              className="mt-1 w-full rounded border border-border bg-background px-3 py-2"
            />
          </label>
        </div>

        {/* PKR Unit Economics */}
        <div className="rounded-lg border border-border bg-background p-3 space-y-2">
          <p className="font-bold text-foreground">Pakistan (PKR) — Independent Pricing &amp; Margin</p>
          <div className="grid gap-2 sm:grid-cols-4">
            <NumField label="Selling Price" val={draft.pkrPrice} onChange={(v) => setDraft({ ...draft, pkrPrice: v })} />
            <NumField label="Benchmark" val={draft.pkrBenchmarkPrice} onChange={(v) => setDraft({ ...draft, pkrBenchmarkPrice: v })} />
            <NumField label="Delivery Cost" val={draft.pkrDeliveryCost} onChange={(v) => setDraft({ ...draft, pkrDeliveryCost: v })} />
            <NumField label="Overhead" val={draft.pkrOverheadCost} onChange={(v) => setDraft({ ...draft, pkrOverheadCost: v })} />
          </div>
          <p className={`text-[11px] font-semibold ${pkMetrics.isProfitable ? "text-emerald-700" : "text-destructive"}`}>
            Profit: {formatMoney(pkMetrics.grossProfit, "PKR")} ({pkMetrics.marginPct.toFixed(1)}% margin) ·{" "}
            {pkMetrics.isBelowBenchmark
              ? `${Math.abs(pkMetrics.pctVsBenchmark).toFixed(1)}% below benchmark`
              : "At or above benchmark"}
          </p>
        </div>

        {/* USDT Unit Economics */}
        <div className="rounded-lg border border-border bg-background p-3 space-y-2">
          <p className="font-bold text-foreground">International (USDT) — Independent Pricing &amp; Margin</p>
          <div className="grid gap-2 sm:grid-cols-4">
            <NumField label="Selling Price" val={draft.usdtPrice} onChange={(v) => setDraft({ ...draft, usdtPrice: v })} />
            <NumField label="Benchmark" val={draft.usdtBenchmarkPrice} onChange={(v) => setDraft({ ...draft, usdtBenchmarkPrice: v })} />
            <NumField label="Delivery Cost" val={draft.usdtDeliveryCost} onChange={(v) => setDraft({ ...draft, usdtDeliveryCost: v })} />
            <NumField label="Overhead" val={draft.usdtOverheadCost} onChange={(v) => setDraft({ ...draft, usdtOverheadCost: v })} />
          </div>
          <p className={`text-[11px] font-semibold ${usMetrics.isProfitable ? "text-emerald-700" : "text-destructive"}`}>
            Profit: {formatMoney(usMetrics.grossProfit, "USDT")} ({usMetrics.marginPct.toFixed(1)}% margin) ·{" "}
            {usMetrics.isBelowBenchmark
              ? `${Math.abs(usMetrics.pctVsBenchmark).toFixed(1)}% below benchmark`
              : "At or above benchmark"}
          </p>
        </div>

        <label className="block">
          <span className="font-semibold">Description</span>
          <textarea rows={2} value={draft.description ?? ""} onChange={(e) => setDraft({ ...draft, description: e.target.value })} className="mt-1 w-full rounded border border-border bg-background px-3 py-2" />
        </label>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="font-semibold">Features (one per line)</span>
            <textarea rows={4} value={featuresText} onChange={(e) => setFeaturesText(e.target.value)} className="mt-1 w-full rounded border border-border bg-background px-3 py-2" />
          </label>
          <label className="block">
            <span className="font-semibold">Deliverables (one per line)</span>
            <textarea rows={4} value={deliverablesText} onChange={(e) => setDeliverablesText(e.target.value)} className="mt-1 w-full rounded border border-border bg-background px-3 py-2" />
          </label>
        </div>

        <div className="flex flex-wrap gap-4 font-semibold">
          <label className="flex items-center gap-1.5"><input type="checkbox" checked={Boolean(draft.isPopular)} onChange={(e) => setDraft({ ...draft, isPopular: e.target.checked })} /> Popular</label>
          <label className="flex items-center gap-1.5"><input type="checkbox" checked={Boolean(draft.isStartingPrice)} onChange={(e) => setDraft({ ...draft, isStartingPrice: e.target.checked })} /> Starting price</label>
          <label className="flex items-center gap-1.5"><input type="checkbox" checked={Boolean(draft.isCustomQuote)} onChange={(e) => setDraft({ ...draft, isCustomQuote: e.target.checked })} /> Custom quote</label>
          <label className="flex items-center gap-1.5"><input type="checkbox" checked={draft.priceVisible !== false} onChange={(e) => setDraft({ ...draft, priceVisible: e.target.checked })} /> Show price</label>
          <label className="flex items-center gap-1.5"><input type="checkbox" checked={draft.isActive !== false} onChange={(e) => setDraft({ ...draft, isActive: e.target.checked })} /> Active</label>
        </div>

        <label className="block">
          <span className="font-semibold">Audit reason (logged in Pricing History)</span>
          <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Updated after Q4 competitor review" className="mt-1 w-full rounded border border-border bg-background px-3 py-2" />
        </label>

        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" size="sm" onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="hero" size="sm" disabled={saving}>Save &amp; Publish Tier</Button>
        </div>
      </form>
    </ModalShell>
  );
}

function PackageEditorModal({
  pkg,
  tiers,
  services,
  saving,
  onClose,
  onSave,
}: {
  pkg: Partial<PricingPackage>;
  tiers: PricingServiceTier[];
  services: PricingService[];
  saving: boolean;
  onClose: () => void;
  onSave: (draft: Record<string, unknown>) => Promise<void>;
}) {
  const [draft, setDraft] = useState(pkg);
  const [includedFeaturesText, setIncludedFeaturesText] = useState((pkg.includedFeatures ?? []).join("\n"));
  const [excludedFeaturesText, setExcludedFeaturesText] = useState((pkg.excludedFeatures ?? []).join("\n"));
  const [labelsText, setLabelsText] = useState((pkg.includedServiceLabels ?? []).join("\n"));

  const toggleTier = (id: string) => {
    const current = draft.includedTierIds ?? [];
    setDraft({
      ...draft,
      includedTierIds: current.includes(id) ? current.filter((x) => x !== id) : [...current, id],
    });
  };

  const svcNameMap = new Map(services.map((s) => [s.id, s.title]));
  const tiersById = new Map(tiers.map((t) => [t.id, t]));
  const liveValuePkr = (draft.includedTierIds ?? []).reduce((sum, id) => sum + (tiersById.get(id)?.pkrPrice ?? 0), 0);
  const liveValueUsdt = (draft.includedTierIds ?? []).reduce((sum, id) => sum + (tiersById.get(id)?.usdtPrice ?? 0), 0);

  return (
    <ModalShell title={pkg.id ? `Edit Package: ${pkg.name}` : "Create Bundle Package"} onClose={onClose}>
      <form
        className="space-y-4 text-xs"
        onSubmit={(e) => {
          e.preventDefault();
          void onSave({
            ...draft,
            includedFeatures: includedFeaturesText.split("\n").map((s) => s.trim()).filter(Boolean),
            excludedFeatures: excludedFeaturesText.split("\n").map((s) => s.trim()).filter(Boolean),
            includedServiceLabels: labelsText.split("\n").map((s) => s.trim()).filter(Boolean),
          });
        }}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block"><span className="font-semibold">Package name *</span><input required value={draft.name ?? ""} onChange={(e) => setDraft({ ...draft, name: e.target.value })} className="mt-1 w-full rounded border border-border bg-background px-3 py-2" /></label>
          <label className="block"><span className="font-semibold">Slug</span><input value={draft.slug ?? ""} onChange={(e) => setDraft({ ...draft, slug: e.target.value })} className="mt-1 w-full rounded border border-border bg-background px-3 py-2" /></label>
          <label className="block"><span className="font-semibold">Billing</span>
            <select value={draft.billingFrequency ?? "one_time"} onChange={(e) => setDraft({ ...draft, billingFrequency: e.target.value as PricingPackage["billingFrequency"] })} className="mt-1 w-full rounded border border-border bg-background px-3 py-2">
              <option value="one_time">One-time</option>
              <option value="monthly">Monthly</option>
              <option value="hybrid">Hybrid</option>
              <option value="custom">Custom quote</option>
            </select>
          </label>
          <label className="block"><span className="font-semibold">Delivery timeline</span><input value={draft.deliveryTimeline ?? ""} onChange={(e) => setDraft({ ...draft, deliveryTimeline: e.target.value })} className="mt-1 w-full rounded border border-border bg-background px-3 py-2" /></label>
        </div>

        <div>
          <p className="font-semibold">Included Service Tiers (drives real mathematical individual value)</p>
          <div className="mt-2 grid max-h-40 gap-1.5 overflow-y-auto rounded border border-border bg-background p-2 sm:grid-cols-2">
            {tiers.map((t) => (
              <label key={t.id} className="flex items-center gap-2 text-[11px]">
                <input
                  type="checkbox"
                  checked={(draft.includedTierIds ?? []).includes(t.id)}
                  onChange={() => toggleTier(t.id)}
                />
                <span>{svcNameMap.get(t.serviceId)} — {t.name}</span>
              </label>
            ))}
          </div>
          <p className="mt-1 text-[11px] font-semibold text-primary">
            Combined standalone value: {formatMoney(liveValuePkr, "PKR")} / {formatMoney(liveValueUsdt, "USDT")}
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-4">
          <NumField label="Bundle PKR" val={draft.pkrPrice} onChange={(v) => setDraft({ ...draft, pkrPrice: v })} />
          <NumField label="Delivery Cost PKR" val={draft.pkrDeliveryCost} onChange={(v) => setDraft({ ...draft, pkrDeliveryCost: v })} />
          <NumField label="Bundle USDT" val={draft.usdtPrice} onChange={(v) => setDraft({ ...draft, usdtPrice: v })} />
          <NumField label="Delivery Cost USDT" val={draft.usdtDeliveryCost} onChange={(v) => setDraft({ ...draft, usdtDeliveryCost: v })} />
        </div>

        <label className="block"><span className="font-semibold">Tagline</span><input value={draft.tagline ?? ""} onChange={(e) => setDraft({ ...draft, tagline: e.target.value })} className="mt-1 w-full rounded border border-border bg-background px-3 py-2" /></label>
        <label className="block"><span className="font-semibold">Bundled service labels (one per line)</span><textarea rows={2} value={labelsText} onChange={(e) => setLabelsText(e.target.value)} className="mt-1 w-full rounded border border-border bg-background px-3 py-2" /></label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block"><span className="font-semibold">Included features (one per line)</span><textarea rows={3} value={includedFeaturesText} onChange={(e) => setIncludedFeaturesText(e.target.value)} className="mt-1 w-full rounded border border-border bg-background px-3 py-2" /></label>
          <label className="block"><span className="font-semibold">Excluded features (one per line)</span><textarea rows={3} value={excludedFeaturesText} onChange={(e) => setExcludedFeaturesText(e.target.value)} className="mt-1 w-full rounded border border-border bg-background px-3 py-2" /></label>
        </div>
        <div className="flex flex-wrap gap-4 font-semibold">
          <label className="flex items-center gap-1.5"><input type="checkbox" checked={Boolean(draft.isPopular)} onChange={(e) => setDraft({ ...draft, isPopular: e.target.checked })} /> Highlight Popular</label>
          <label className="flex items-center gap-1.5"><input type="checkbox" checked={Boolean(draft.isCustomQuote)} onChange={(e) => setDraft({ ...draft, isCustomQuote: e.target.checked })} /> Custom Quote</label>
          <label className="flex items-center gap-1.5"><input type="checkbox" checked={draft.isActive !== false} onChange={(e) => setDraft({ ...draft, isActive: e.target.checked })} /> Active</label>
        </div>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" size="sm" onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="hero" size="sm" disabled={saving}>Save Package</Button>
        </div>
      </form>
    </ModalShell>
  );
}

function AddonEditorModal({
  addon,
  saving,
  onClose,
  onSave,
}: {
  addon: Partial<PricingAddon>;
  saving: boolean;
  onClose: () => void;
  onSave: (draft: Record<string, unknown>) => Promise<void>;
}) {
  const [draft, setDraft] = useState(addon);
  return (
    <ModalShell title={addon.id ? "Edit Add-On" : "New Add-On"} onClose={onClose}>
      <form className="space-y-3 text-xs" onSubmit={(e) => { e.preventDefault(); void onSave({ ...draft }); }}>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block"><span className="font-semibold">Name *</span><input required value={draft.name ?? ""} onChange={(e) => setDraft({ ...draft, name: e.target.value })} className="mt-1 w-full rounded border border-border bg-background px-3 py-2" /></label>
          <label className="block"><span className="font-semibold">Unit label</span><input value={draft.unitLabel ?? ""} onChange={(e) => setDraft({ ...draft, unitLabel: e.target.value })} placeholder="per page / /month / one-time" className="mt-1 w-full rounded border border-border bg-background px-3 py-2" /></label>
          <NumField label="PKR Price" val={draft.pkrPrice} onChange={(v) => setDraft({ ...draft, pkrPrice: v })} />
          <NumField label="USDT Price" val={draft.usdtPrice} onChange={(v) => setDraft({ ...draft, usdtPrice: v })} />
        </div>
        <label className="block"><span className="font-semibold">Description</span><textarea rows={2} value={draft.description ?? ""} onChange={(e) => setDraft({ ...draft, description: e.target.value })} className="mt-1 w-full rounded border border-border bg-background px-3 py-2" /></label>
        <label className="flex items-center gap-2 font-semibold"><input type="checkbox" checked={draft.isActive !== false} onChange={(e) => setDraft({ ...draft, isActive: e.target.checked })} /> Active</label>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" size="sm" onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="hero" size="sm" disabled={saving}>Save Add-On</Button>
        </div>
      </form>
    </ModalShell>
  );
}

function DiscountEditorModal({
  discount,
  saving,
  onClose,
  onSave,
}: {
  discount: Partial<PricingDiscount>;
  saving: boolean;
  onClose: () => void;
  onSave: (draft: Record<string, unknown>) => Promise<void>;
}) {
  const [draft, setDraft] = useState(discount);
  return (
    <ModalShell title={discount.id ? "Edit Promotion" : "New Promotion"} onClose={onClose}>
      <form className="space-y-3 text-xs" onSubmit={(e) => { e.preventDefault(); void onSave({ ...draft }); }}>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block"><span className="font-semibold">Name *</span><input required value={draft.name ?? ""} onChange={(e) => setDraft({ ...draft, name: e.target.value })} className="mt-1 w-full rounded border border-border bg-background px-3 py-2" /></label>
          <label className="block"><span className="font-semibold">Code</span><input value={draft.code ?? ""} onChange={(e) => setDraft({ ...draft, code: e.target.value })} className="mt-1 w-full rounded border border-border bg-background px-3 py-2" /></label>
          <NumField label="Value (PKR or %)" val={draft.valuePkr} onChange={(v) => setDraft({ ...draft, valuePkr: v })} />
          <NumField label="Value (USDT or %)" val={draft.valueUsdt} onChange={(v) => setDraft({ ...draft, valueUsdt: v })} />
          <label className="block"><span className="font-semibold">Valid from</span><input type="date" value={(draft.validFrom ?? "").slice(0, 10)} onChange={(e) => setDraft({ ...draft, validFrom: e.target.value })} className="mt-1 w-full rounded border border-border bg-background px-3 py-2" /></label>
          <label className="block"><span className="font-semibold">Valid until</span><input type="date" value={(draft.validUntil ?? "").slice(0, 10)} onChange={(e) => setDraft({ ...draft, validUntil: e.target.value })} className="mt-1 w-full rounded border border-border bg-background px-3 py-2" /></label>
        </div>
        <label className="block"><span className="font-semibold">Description</span><input value={draft.description ?? ""} onChange={(e) => setDraft({ ...draft, description: e.target.value })} className="mt-1 w-full rounded border border-border bg-background px-3 py-2" /></label>
        <label className="flex items-center gap-2 font-semibold"><input type="checkbox" checked={Boolean(draft.isActive)} onChange={(e) => setDraft({ ...draft, isActive: e.target.checked })} /> Active (display publicly)</label>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" size="sm" onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="hero" size="sm" disabled={saving}>Save Promotion</Button>
        </div>
      </form>
    </ModalShell>
  );
}

function CompetitorEditorModal({
  record,
  services,
  saving,
  onClose,
  onSave,
}: {
  record: Partial<CompetitorRecord>;
  services: PricingService[];
  saving: boolean;
  onClose: () => void;
  onSave: (draft: Record<string, unknown>) => Promise<void>;
}) {
  const [draft, setDraft] = useState(record);
  return (
    <ModalShell title={record.id ? "Edit Competitor Record" : "Add Verified Competitor Record"} onClose={onClose}>
      <form className="space-y-3 text-xs" onSubmit={(e) => { e.preventDefault(); void onSave({ ...draft }); }}>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block"><span className="font-semibold">Competitor name *</span><input required value={draft.competitorName ?? ""} onChange={(e) => setDraft({ ...draft, competitorName: e.target.value })} className="mt-1 w-full rounded border border-border bg-background px-3 py-2" /></label>
          <label className="block"><span className="font-semibold">Website URL *</span><input required type="url" value={draft.websiteUrl ?? ""} onChange={(e) => setDraft({ ...draft, websiteUrl: e.target.value })} className="mt-1 w-full rounded border border-border bg-background px-3 py-2" /></label>
          <label className="block"><span className="font-semibold">Market</span>
            <select value={draft.market ?? "PK"} onChange={(e) => setDraft({ ...draft, market: e.target.value as CompetitorRecord["market"] })} className="mt-1 w-full rounded border border-border bg-background px-3 py-2">
              <option value="PK">PK</option><option value="US">US</option><option value="UK">UK</option><option value="UAE">UAE</option><option value="GLOBAL">GLOBAL</option>
            </select>
          </label>
          <label className="block"><span className="font-semibold">Service</span>
            <select value={draft.serviceSlug ?? ""} onChange={(e) => setDraft({ ...draft, serviceSlug: e.target.value })} className="mt-1 w-full rounded border border-border bg-background px-3 py-2">
              {services.map((s) => <option key={s.slug} value={s.slug}>{s.title}</option>)}
            </select>
          </label>
          <label className="block"><span className="font-semibold">Service label</span><input value={draft.serviceLabel ?? ""} onChange={(e) => setDraft({ ...draft, serviceLabel: e.target.value })} className="mt-1 w-full rounded border border-border bg-background px-3 py-2" /></label>
          <label className="block"><span className="font-semibold">Currency</span><input value={draft.currency ?? "PKR"} onChange={(e) => setDraft({ ...draft, currency: e.target.value.toUpperCase() })} className="mt-1 w-full rounded border border-border bg-background px-3 py-2" /></label>
          <NumField label="Price (min/fixed)" val={draft.publishedPrice ?? 0} onChange={(v) => setDraft({ ...draft, publishedPrice: v })} />
          <NumField label="Price (max, optional)" val={draft.publishedPriceMax ?? 0} onChange={(v) => setDraft({ ...draft, publishedPriceMax: v || null })} />
        </div>
        <label className="block"><span className="font-semibold">Included features</span><textarea rows={2} value={draft.includedFeatures ?? ""} onChange={(e) => setDraft({ ...draft, includedFeatures: e.target.value })} className="mt-1 w-full rounded border border-border bg-background px-3 py-2" /></label>
        <label className="block"><span className="font-semibold">Source URL</span><input type="url" value={draft.sourceUrl ?? ""} onChange={(e) => setDraft({ ...draft, sourceUrl: e.target.value })} className="mt-1 w-full rounded border border-border bg-background px-3 py-2" /></label>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" size="sm" onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="hero" size="sm" disabled={saving}>Save Record</Button>
        </div>
      </form>
    </ModalShell>
  );
}

function NumField({
  label,
  val,
  onChange,
}: {
  label: string;
  val: number | undefined;
  onChange: (n: number) => void;
}) {
  return (
    <label className="block">
      <span className="font-semibold text-muted-foreground">{label}</span>
      <input
        type="number"
        min={0}
        step="0.01"
        value={val ?? 0}
        onChange={(e) => onChange(Number(e.target.value) || 0)}
        className="mt-1 w-full rounded border border-border bg-background px-2.5 py-1.5"
      />
    </label>
  );
}
