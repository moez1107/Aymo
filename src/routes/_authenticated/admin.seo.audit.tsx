import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Download, RefreshCw } from "lucide-react";
import {
  exportCsv,
  getFullPublicUrlInventory,
  runDeterministicSeoAudit,
} from "@/lib/seo-inventory";
import { useBrandSettings, useBusinessLocations } from "@/lib/seo-store";

export const Route = createFileRoute("/_authenticated/admin/seo/audit")({
  component: AdminSeoAuditPage,
});

const SEVERITIES = ["all", "critical", "high", "medium", "low"] as const;

function AdminSeoAuditPage() {
  const [severity, setSeverity] = useState<(typeof SEVERITIES)[number]>("all");
  const [resolvedIds, setResolvedIds] = useState<Set<string>>(new Set());
  const [runStamp, setRunStamp] = useState(() => new Date().toLocaleTimeString());
  const { brand } = useBrandSettings();
  const { locations } = useBusinessLocations();

  const verified = locations.filter((l) => l.verification_status === "verified" && l.is_active);
  const pending = locations.filter((l) => l.verification_status === "pending_verification");

  const socialProfilesCount = useMemo(
    () => Object.values(brand.social_profiles || {}).filter((u) => Boolean(u?.trim())).length,
    [brand.social_profiles],
  );

  const audit = useMemo(() => {
    const inventory = getFullPublicUrlInventory(verified);
    return runDeterministicSeoAudit({
      inventory,
      pendingLocationCount: pending.length,
      verifiedLocationCount: verified.length,
      hasContactEmail: Boolean(brand.business_email?.trim()),
      hasContactPhone: Boolean(brand.business_phone?.trim()),
      socialProfilesCount,
      gscConnected: false,
      bingConnected: false,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runStamp, verified.length, pending.length, brand.business_email, brand.business_phone, socialProfilesCount]);

  const filtered = audit.issues.filter((i) => severity === "all" || i.severity === severity);

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-espresso/10 pb-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-espresso">
            Automated Technical SEO Audit
          </h1>
          <p className="mt-1 text-xs text-foreground/65">
            Live deterministic checks across all public URLs: titles, descriptions, duplicates, HTTPS canonicals, sitemap eligibility, schema coverage, and local verification. Last run: {runStamp}.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setRunStamp(new Date().toLocaleTimeString())}
            className="inline-flex items-center gap-1.5 rounded-lg border border-espresso/15 bg-white/80 px-3 py-2 text-xs font-semibold text-espresso hover:bg-white"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Re-run Audit
          </button>
          <button
            type="button"
            onClick={() =>
              exportCsv(
                "aymo-seo-audit.csv",
                audit.issues.map((i) => ({
                  severity: i.severity,
                  code: i.issueCode,
                  url: i.affectedUrl,
                  title: i.title,
                  recommended_fix: i.recommendedFix,
                  status: resolvedIds.has(i.id) ? "resolved" : i.status,
                })),
              )
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-espresso px-3 py-2 text-xs font-semibold text-white hover:bg-cocoa"
          >
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {SEVERITIES.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSeverity(s)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition-colors ${
                severity === s
                  ? "bg-espresso text-white"
                  : "border border-espresso/12 bg-white/75 text-espresso/80 hover:bg-white"
              }`}
            >
              {s} ({s === "all" ? audit.issues.length : audit.issues.filter((i) => i.severity === s).length})
            </button>
          ))}
        </div>
        <div className="text-xs font-bold text-espresso">
          Health Score: <span className="text-primary">{audit.healthScore}/100</span>
        </div>
      </div>

      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-6 text-center text-xs font-semibold text-emerald-800">
            No issues found for this severity filter.
          </div>
        ) : (
          filtered.map((issue) => {
            const done = resolvedIds.has(issue.id);
            return (
              <article
                key={issue.id}
                className={`rounded-2xl border border-espresso/10 bg-white/75 p-4 backdrop-blur-md space-y-2 ${
                  done ? "opacity-60" : ""
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                        issue.severity === "critical"
                          ? "bg-red-100 text-red-700"
                          : issue.severity === "high"
                            ? "bg-orange-100 text-orange-700"
                            : issue.severity === "medium"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {issue.severity}
                    </span>
                    <h2 className="text-sm font-bold text-espresso">{issue.title}</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const next = new Set(resolvedIds);
                      if (done) next.delete(issue.id);
                      else next.add(issue.id);
                      setResolvedIds(next);
                    }}
                    className="text-xs font-semibold text-primary hover:underline"
                  >
                    {done ? "Reopen" : "Mark Reviewed"}
                  </button>
                </div>
                <p className="font-mono text-[11px] text-foreground/65">{issue.affectedUrl}</p>
                <p className="text-xs text-foreground/75">{issue.explanation}</p>
                <div className="rounded-xl bg-sand/50 px-3 py-2 text-xs text-espresso">
                  <strong>Recommended Fix:</strong> {issue.recommendedFix}
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
