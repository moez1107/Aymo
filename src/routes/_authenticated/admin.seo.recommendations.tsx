import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { CheckCircle2, Download } from "lucide-react";
import {
  exportCsv,
  getFullPublicUrlInventory,
  runDeterministicSeoAudit,
} from "@/lib/seo-inventory";
import { useBrandSettings, useBusinessLocations } from "@/lib/seo-store";

export const Route = createFileRoute("/_authenticated/admin/seo/recommendations")({
  component: AdminSeoRecommendationsPage,
});

const PRIORITIES = ["all", "critical", "high", "medium", "low"] as const;

function AdminSeoRecommendationsPage() {
  const [doneKeys, setDoneKeys] = useState<Set<string>>(new Set());
  const [priority, setPriority] = useState<(typeof PRIORITIES)[number]>("all");
  const { brand } = useBrandSettings();
  const { locations } = useBusinessLocations();

  const verified = useMemo(
    () => locations.filter((l) => l.verification_status === "verified" && l.is_active),
    [locations],
  );
  const pending = useMemo(
    () => locations.filter((l) => l.verification_status === "pending_verification"),
    [locations],
  );
  const socialProfilesCount = useMemo(
    () => Object.values(brand.social_profiles || {}).filter((u) => Boolean(u?.trim())).length,
    [brand.social_profiles],
  );

  const recs = useMemo(() => {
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
    }).recommendations;
  }, [verified, pending.length, brand.business_email, brand.business_phone, socialProfilesCount]);

  const filtered = recs.filter((r) => priority === "all" || r.priority === priority);

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-espresso/10 pb-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-espresso">
            SEO Recommendation Engine
          </h1>
          <p className="mt-1 text-xs text-foreground/65">
            Actionable recommendations generated from real configuration, content, and verification state. Production metadata is never modified automatically without admin approval.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            exportCsv(
              "aymo-seo-recommendations.csv",
              recs.map((r) => ({
                priority: r.priority,
                category: r.category,
                affected_url: r.affectedUrl,
                what_is_wrong: r.whatIsWrong,
                why_it_matters: r.whyItMatters,
                recommended_action: r.recommendedAction,
                status: doneKeys.has(r.recKey) ? "done" : r.status,
              })),
            )
          }
          className="inline-flex items-center gap-1.5 rounded-lg bg-espresso px-3.5 py-2 text-xs font-semibold text-white hover:bg-cocoa"
        >
          <Download className="h-3.5 w-3.5" /> Export CSV
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {PRIORITIES.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => setPriority(p)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition-colors ${
              priority === p
                ? "bg-espresso text-white"
                : "border border-espresso/12 bg-white/75 text-espresso/80 hover:bg-white"
            }`}
          >
            {p} ({p === "all" ? recs.length : recs.filter((r) => r.priority === p).length})
          </button>
        ))}
      </div>

      <div className="space-y-4">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/75 p-6 text-center text-xs font-semibold text-emerald-800">
            No recommendations in this priority filter.
          </div>
        ) : (
          filtered.map((rec) => {
            const isDone = doneKeys.has(rec.recKey);
            return (
              <article
                key={rec.recKey}
                className={`rounded-2xl border border-espresso/10 bg-white/75 p-5 space-y-2.5 ${
                  isDone ? "opacity-60" : ""
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-primary/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary">
                      {rec.priority}
                    </span>
                    <span className="text-xs font-bold text-espresso">{rec.category}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const next = new Set(doneKeys);
                      if (isDone) next.delete(rec.recKey);
                      else next.add(rec.recKey);
                      setDoneKeys(next);
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> {isDone ? "Completed" : "Mark Complete"}
                  </button>
                </div>
                <p className="text-xs font-semibold text-espresso">{rec.whatIsWrong}</p>
                <p className="text-xs text-foreground/70"><strong>Why it matters:</strong> {rec.whyItMatters}</p>
                <p className="text-xs text-foreground/70"><strong>What to do:</strong> {rec.recommendedAction}</p>
                <p className="text-xs text-foreground/65"><strong>Expected benefit (qualitative):</strong> {rec.expectedBenefit}</p>
                <div className="font-mono text-[11px] text-foreground/55">Affected: {rec.affectedUrl} · Path: {rec.suggestedImplementation}</div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
