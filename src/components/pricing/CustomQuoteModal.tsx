import { useEffect, useMemo, useState, type FormEvent } from "react";
import { CheckCircle2, Loader2, Send, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePricing } from "@/lib/use-pricing";
import { toast } from "sonner";
import { trackMetaLead } from "@/lib/meta-pixel/events";
import { ANALYTICS_EVENTS } from "@/lib/analytics-config";
import { track } from "@/lib/track";

export interface CustomQuoteModalProps {
  open: boolean;
  onClose: () => void;
  defaultServiceSlug?: string | undefined;
  defaultPackageId?: string | undefined;
  defaultTitle?: string | undefined;
}

const TIMELINE_OPTIONS = [
  "Immediately (1–2 weeks)",
  "Within 1 month",
  "Within 2–3 months",
  "Flexible / Planning ahead",
];

export function CustomQuoteModal({
  open,
  onClose,
  defaultServiceSlug = "",
  defaultPackageId = "",
  defaultTitle,
}: CustomQuoteModalProps) {
  const { data, currency, geo, formatMoney, testCountryOverride } = usePricing();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [company, setCompany] = useState("");
  const [serviceSlug, setServiceSlug] = useState(defaultServiceSlug);
  const [packageId, setPackageId] = useState(defaultPackageId);
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([]);
  const [budgetRange, setBudgetRange] = useState("");
  const [timeline, setTimeline] = useState(TIMELINE_OPTIONS[1]!);
  const [projectDetails, setProjectDetails] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setServiceSlug(defaultServiceSlug);
      setPackageId(defaultPackageId);
      setSubmittedRef(null);
      setBudgetRange("");
    }
  }, [open, defaultServiceSlug, defaultPackageId]);

  const toggleAddon = (id: string) => {
    setSelectedAddonIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const compatibleAddons = useMemo(() => {
    if (!serviceSlug) return data.addons;
    const filtered = data.addons.filter(
      (a) => a.compatibleServiceSlugs.length === 0 || a.compatibleServiceSlugs.includes(serviceSlug),
    );
    return filtered.length > 0 ? filtered : data.addons;
  }, [data.addons, serviceSlug]);

  const liveEstimate = useMemo(() => {
    let total = 0;
    if (packageId) {
      const pkg = data.packages.find((p) => p.id === packageId);
      if (pkg && !pkg.isCustomQuote) total += pkg.price;
    } else if (serviceSlug) {
      const svc = data.services.find((s) => s.slug === serviceSlug);
      const firstTier = svc?.tiers.find((t) => !t.isCustomQuote && t.price > 0);
      if (firstTier) total += firstTier.price;
    }
    for (const id of selectedAddonIds) {
      const addon = data.addons.find((a) => a.id === id);
      if (addon) total += addon.price;
    }
    return total;
  }, [data.packages, data.services, data.addons, packageId, serviceSlug, selectedAddonIds]);

  if (!open) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/pricing/quotes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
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
          testCountry: testCountryOverride,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; quoteId?: string; error?: string };
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "Could not submit your quote request.");
      }
      track(
        ANALYTICS_EVENTS.QUOTE_SUBMIT,
        {
          placement: "custom_quote_modal",
          service: defaultTitle || serviceSlug || "Custom Proposal",
        },
        { beacon: true },
      );
      trackMetaLead({
        leadSource: "custom_quote_modal",
        serviceName: defaultTitle || serviceSlug || "Custom Proposal",
        serviceSlug: serviceSlug || undefined,
        userData: {
          email: email.trim().toLowerCase(),
          phone: phone.trim() || undefined,
          name: name.trim() || undefined,
        },
      });
      setSubmittedRef(json.quoteId || "submitted");
      toast.success("Quotation request received. Our team will respond within 24–48 business hours.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to submit quote request");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-espresso/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="custom-quote-title"
      onClick={onClose}
    >
      <div
        className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-2xl sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close quotation modal"
          className="absolute right-4 top-4 rounded-full border border-border bg-background p-2 text-muted-foreground transition hover:text-foreground"
        >
          <X className="size-4" />
        </button>

        <p className="eyebrow">Custom Quotation ({currency})</p>
        <h2 id="custom-quote-title" className="mt-1 font-display text-2xl font-extrabold text-foreground">
          {defaultTitle || "Request a Tailored Written Quote"}
        </h2>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Pricing currency is automatically matched to your region ({geo.countryName} · {currency}). Final milestones and deliverables are confirmed in writing before work begins.
        </p>

        {submittedRef ? (
          <div className="mt-6 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-6 text-center">
            <CheckCircle2 className="mx-auto size-10 text-emerald-600" />
            <h3 className="mt-3 font-display text-xl font-extrabold text-foreground">
              Quotation Request Sent
            </h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Reference ID: <strong className="font-mono text-foreground">{submittedRef}</strong> ({currency}).
              We have logged your requirements in our admin dashboard and will reply with a line-by-line quotation.
            </p>
            <Button type="button" variant="hero" className="mt-5" onClick={onClose}>
              Done
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm">
                <span className="font-semibold text-foreground">Full name *</span>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary"
                  placeholder="Ali Raza / Sarah Khan"
                />
              </label>
              <label className="block text-sm">
                <span className="font-semibold text-foreground">Business email *</span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary"
                  placeholder="you@company.com"
                />
              </label>
              <label className="block text-sm">
                <span className="font-semibold text-foreground">WhatsApp / Phone</span>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary"
                  placeholder="+92 / +44 / +1 ..."
                />
              </label>
              <label className="block text-sm">
                <span className="font-semibold text-foreground">Company / Brand</span>
                <input
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary"
                  placeholder="Your company name"
                />
              </label>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm">
                <span className="font-semibold text-foreground">Select service</span>
                <select
                  value={serviceSlug}
                  onChange={(e) => {
                    setServiceSlug(e.target.value);
                    if (e.target.value) setPackageId("");
                  }}
                  className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary"
                >
                  <option value="">Choose an individual service…</option>
                  {data.services.map((s) => (
                    <option key={s.id} value={s.slug}>
                      {s.title}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-sm">
                <span className="font-semibold text-foreground">Or select a package</span>
                <select
                  value={packageId}
                  onChange={(e) => {
                    setPackageId(e.target.value);
                    if (e.target.value) setServiceSlug("");
                  }}
                  className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary"
                >
                  <option value="">Choose a bundle package…</option>
                  {data.packages.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} {p.isCustomQuote ? "(Custom)" : `(${formatMoney(p.price)})`}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div>
              <p className="text-sm font-semibold text-foreground">Optional add-ons ({currency})</p>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {compatibleAddons.map((addon) => {
                  const checked = selectedAddonIds.includes(addon.id);
                  return (
                    <label
                      key={addon.id}
                      className={`flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 text-xs transition ${
                        checked
                          ? "border-primary bg-primary/5"
                          : "border-border bg-background hover:border-primary/40"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleAddon(addon.id)}
                        className="mt-0.5 accent-primary"
                      />
                      <span className="flex-1">
                        <span className="block font-semibold text-foreground">{addon.name}</span>
                        <span className="text-muted-foreground">
                          +{formatMoney(addon.price)} {addon.unitLabel}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm">
                <span className="font-semibold text-foreground">Budget range ({currency})</span>
                <select
                  value={budgetRange}
                  onChange={(e) => setBudgetRange(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary"
                >
                  <option value="">Select budget range…</option>
                  {data.budgetRanges.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-sm">
                <span className="font-semibold text-foreground">Target timeline</span>
                <select
                  value={timeline}
                  onChange={(e) => setTimeline(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary"
                >
                  {TIMELINE_OPTIONS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="block text-sm">
              <span className="font-semibold text-foreground">Project goals &amp; requirements</span>
              <textarea
                rows={4}
                value={projectDetails}
                onChange={(e) => setProjectDetails(e.target.value)}
                className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary"
                placeholder="Tell us about your website, target market, features needed, or current challenges…"
              />
            </label>

            {liveEstimate > 0 && (
              <div className="flex items-center justify-between rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 text-sm">
                <span className="text-muted-foreground">
                  Indicative starting estimate (re-verified server-side)
                </span>
                <strong className="font-display text-lg font-extrabold text-primary">
                  {formatMoney(liveEstimate)}
                </strong>
              </div>
            )}

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" variant="hero" disabled={submitting}>
                {submitting ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
                Submit Quote Request
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
