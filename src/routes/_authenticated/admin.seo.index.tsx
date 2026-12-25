import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileCode2,
  Globe2,
  MapPin,
  PlugZap,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  getFullPublicUrlInventory,
  runDeterministicSeoAudit,
} from "@/lib/seo-inventory";
import { useBrandSettings, useBusinessLocations } from "@/lib/seo-store";

export const Route = createFileRoute("/_authenticated/admin/seo/")({
  component: SeoCommandCenterPage,
});

const DATE_RANGES = ["7d", "28d", "3m", "6m"] as const;

function SeoCommandCenterPage() {
  const [range, setRange] = useState<(typeof DATE_RANGES)[number]>("28d");
  const { brand, dbMissing: brandMissing } = useBrandSettings();
  const { locations, dbMissing: locMissing } = useBusinessLocations();

  const verifiedLocations = useMemo(
    () => locations.filter((l) => l.verification_status === "verified" && l.is_active),
    [locations],
  );
  const pendingLocations = useMemo(
    () => locations.filter((l) => l.verification_status === "pending_verification"),
    [locations],
  );

  const inventory = useMemo(
    () => getFullPublicUrlInventory(verifiedLocations),
    [verifiedLocations],
  );

  const socialProfilesCount = useMemo(
    () => Object.values(brand.social_profiles || {}).filter((u) => Boolean(u?.trim())).length,
    [brand.social_profiles],
  );

  const audit = useMemo(
    () =>
      runDeterministicSeoAudit({
        inventory,
        pendingLocationCount: pendingLocations.length,
        verifiedLocationCount: verifiedLocations.length,
        hasContactEmail: Boolean(brand.business_email?.trim()),
        hasContactPhone: Boolean(brand.business_phone?.trim()),
        socialProfilesCount,
        gscConnected: false,
        bingConnected: false,
      }),
    [inventory, pendingLocations.length, verifiedLocations.length, brand.business_email, brand.business_phone, socialProfilesCount],
  );

  const sitemapUrls = inventory.filter((i) => i.indexable && i.includeInSitemap);
  const missingMeta = inventory.filter((i) => !i.title?.trim() || !i.description?.trim());
  const criticalCount = audit.issues.filter((i) => i.severity === "critical").length;
  const highCount = audit.issues.filter((i) => i.severity === "high").length;

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-espresso/10 pb-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-espresso">
            SEO, AEO &amp; GEO Command Center
          </h1>
          <p className="mt-1 text-xs text-foreground/65">
            Real technical inventory, schema health, and verified data status. External search metrics stay blank until Google Search Console or Bing APIs are connected.
          </p>
        </div>
        <div className="flex items-center gap-1 rounded-xl border border-espresso/10 bg-white/70 p-1">
          {DATE_RANGES.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRange(r)}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                range === r ? "bg-espresso text-white" : "text-foreground/70 hover:text-espresso"
              }`}
            >
              {r === "7d" ? "7 Days" : r === "28d" ? "28 Days" : r === "3m" ? "3 Months" : "6 Months"}
            </button>
          ))}
        </div>
      </div>

      {(brandMissing || locMissing) && (
        <div className="rounded-xl border border-amber-300/80 bg-amber-50/90 px-4 py-3 text-xs text-amber-900">
          Run <code className="font-mono font-semibold">supabase/seo-enterprise-setup.sql</code> once in Supabase SQL Editor to persist Brand Settings, Locations, Audits, Redirects, and Integration logs in your database.
        </div>
      )}

      {/* Real Measured Technical Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-espresso/10 bg-white/70 p-5 backdrop-blur-md">
          <div className="flex items-center justify-between text-xs font-semibold text-foreground/60">
            <span>Technical Health Score</span>
            <ShieldCheck className="h-4 w-4 text-primary" />
          </div>
          <div className="mt-2 font-display text-3xl font-bold text-espresso">{audit.healthScore}/100</div>
          <p className="mt-1 text-[11px] text-foreground/55">
            {criticalCount} critical · {highCount} high · {audit.issues.length} total checks
          </p>
        </div>

        <div className="rounded-2xl border border-espresso/10 bg-white/70 p-5 backdrop-blur-md">
          <div className="flex items-center justify-between text-xs font-semibold text-foreground/60">
            <span>Sitemap Eligible URLs</span>
            <Globe2 className="h-4 w-4 text-primary" />
          </div>
          <div className="mt-2 font-display text-3xl font-bold text-espresso">{sitemapUrls.length}</div>
          <p className="mt-1 text-[11px] text-foreground/55">
            {missingMeta.length} missing title/description
          </p>
        </div>

        <div className="rounded-2xl border border-espresso/10 bg-white/70 p-5 backdrop-blur-md">
          <div className="flex items-center justify-between text-xs font-semibold text-foreground/60">
            <span>Verified Locations</span>
            <MapPin className="h-4 w-4 text-primary" />
          </div>
          <div className="mt-2 font-display text-3xl font-bold text-espresso">{verifiedLocations.length}</div>
          <p className="mt-1 text-[11px] text-amber-700">
            {pendingLocations.length} pending verification (not published)
          </p>
        </div>

        <div className="rounded-2xl border border-espresso/10 bg-white/70 p-5 backdrop-blur-md">
          <div className="flex items-center justify-between text-xs font-semibold text-foreground/60">
            <span>External API Providers</span>
            <PlugZap className="h-4 w-4 text-amber-600" />
          </div>
          <div className="mt-2 font-display text-xl font-bold text-espresso">Not connected</div>
          <p className="mt-1 text-[11px] text-foreground/55">
            Clicks, impressions &amp; live rank require API setup
          </p>
        </div>
      </div>

      {/* Honest Data-Source Status Card */}
      <section className="rounded-2xl border border-espresso/10 bg-white/65 p-5 backdrop-blur-md space-y-3">
        <h2 className="font-display text-base font-bold text-espresso">
          Search Performance &amp; AI Visibility ({range.toUpperCase()})
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Organic Clicks", value: "Data source not connected" },
            { label: "Impressions", value: "Data source not connected" },
            { label: "Average CTR / Position", value: "Requires Google Search Console" },
            { label: "AI Citations (GEO)", value: "Requires AI Visibility provider" },
          ].map((item) => (
            <div key={item.label} className="rounded-xl border border-espresso/10 bg-white/80 p-3.5">
              <div className="text-[11px] font-semibold text-foreground/55">{item.label}</div>
              <div className="mt-1 text-xs font-bold text-espresso/80">{item.value}</div>
            </div>
          ))}
        </div>
        <div className="pt-1">
          <Link
            to="/admin/seo/integrations"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline"
          >
            Connect Google Search Console &amp; Bing Webmaster <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>

      {/* Quick Action Modules */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-espresso/10 bg-white/65 p-5 backdrop-blur-md space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-espresso">Top Audit Findings</h2>
            <Link to="/admin/seo/audit" className="text-xs font-bold text-primary hover:underline">
              Full Audit →
            </Link>
          </div>
          {audit.issues.length === 0 ? (
            <p className="flex items-center gap-2 text-xs text-emerald-700">
              <CheckCircle2 className="h-4 w-4" /> All automated technical checks passed.
            </p>
          ) : (
            <ul className="space-y-2">
              {audit.issues.slice(0, 5).map((issue) => (
                <li key={issue.id} className="rounded-xl border border-espresso/10 bg-white/80 px-3 py-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-espresso flex items-center gap-1.5">
                      <AlertTriangle className={`h-3.5 w-3.5 ${issue.severity === "critical" || issue.severity === "high" ? "text-red-600" : "text-amber-600"}`} />
                      {issue.title}
                    </span>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-foreground/55">
                      {issue.severity}
                    </span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-foreground/60 truncate">{issue.affectedUrl}</div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-2xl border border-espresso/10 bg-white/65 p-5 backdrop-blur-md space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-espresso">Priority Next Steps</h2>
            <Link to="/admin/seo/recommendations" className="text-xs font-bold text-primary hover:underline">
              All Recommendations →
            </Link>
          </div>
          <ul className="space-y-2">
            {audit.recommendations.slice(0, 5).map((rec) => (
              <li key={rec.recKey} className="rounded-xl border border-espresso/10 bg-white/80 px-3 py-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-espresso">{rec.category}</span>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-primary">{rec.priority}</span>
                </div>
                <p className="mt-1 text-[11px] text-foreground/70">{rec.whatIsWrong}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Discovery Endpoint Quick Links */}
      <div className="flex flex-wrap gap-2">
        {[
          { label: "robots.txt", href: "/robots.txt" },
          { label: "sitemap.xml", href: "/sitemap.xml" },
          { label: "sitemap-images.xml", href: "/sitemap-images.xml" },
          { label: "llms.txt", href: "/llms.txt" },
          { label: "humans.txt", href: "/humans.txt" },
          { label: "security.txt", href: "/.well-known/security.txt" },
        ].map((ep) => (
          <a
            key={ep.href}
            href={ep.href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-espresso/12 bg-white/75 px-3 py-1.5 text-xs font-semibold text-espresso hover:border-primary/40 hover:text-primary transition-colors"
          >
            <FileCode2 className="h-3.5 w-3.5" /> {ep.label}
          </a>
        ))}
        <Link
          to="/admin/seo/ai-visibility"
          className="inline-flex items-center gap-1.5 rounded-lg bg-espresso px-3 py-1.5 text-xs font-semibold text-white hover:bg-cocoa transition-colors"
        >
          <Sparkles className="h-3.5 w-3.5" /> Open AEO &amp; GEO Readiness
        </Link>
      </div>
    </div>
  );
}
