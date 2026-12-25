import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Globe2,
  PlugZap,
  Sparkles,
} from "lucide-react";
import { articles } from "@/lib/blog-data";
import { services } from "@/lib/services-data";
import {
  analyzeArticleAeo,
  analyzeGeoEntityConsistency,
  analyzeServiceAeo,
} from "@/lib/content-intelligence";
import { useBrandSettings, useBusinessLocations } from "@/lib/seo-store";

export const Route = createFileRoute("/_authenticated/admin/seo/ai-visibility")({
  component: AdminSeoAiVisibilityPage,
});

function AdminSeoAiVisibilityPage() {
  const { brand } = useBrandSettings();
  const { locations } = useBusinessLocations();

  const articleReports = useMemo(() => articles.map(analyzeArticleAeo), []);
  const serviceReports = useMemo(() => services.map(analyzeServiceAeo), []);
  const geoChecks = useMemo(
    () => analyzeGeoEntityConsistency(brand, locations),
    [brand, locations],
  );

  const geoPassed = geoChecks.filter((c) => c.passed).length;

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-espresso/10 pb-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-espresso">
            AEO &amp; GEO Intelligence
          </h1>
          <p className="mt-1 text-xs text-foreground/65">
            Measured readiness checks for Answer Engine Optimization (AEO) and Generative Engine Optimization (GEO). We never fabricate ChatGPT, Gemini, or Perplexity rankings or citation counts.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href="/llms.txt"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg bg-espresso px-3.5 py-2 text-xs font-semibold text-white hover:bg-cocoa"
          >
            View /llms.txt <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <a
            href="/humans.txt"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-espresso/15 bg-white px-3.5 py-2 text-xs font-semibold text-espresso hover:bg-sand/40"
          >
            View /humans.txt <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>

      {/* Honest AI Citation Provider Notice */}
      <div className="rounded-2xl border border-amber-300/80 bg-amber-50/85 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 text-xs text-amber-900">
          <PlugZap className="h-4 w-4 shrink-0 mt-0.5" />
          <div>
            <strong>AI Citation &amp; Visibility Monitor Not Connected.</strong> Publishing{" "}
            <code className="font-mono">llms.txt</code> and clean structured data helps machines understand verified public pages, but does <strong>not</strong> guarantee AI citations or rankings. Live AI mention counts stay blank until <code className="font-mono">AI_VISIBILITY_API_KEY</code> is configured on the server.
          </div>
        </div>
        <Link
          to="/admin/seo/integrations"
          className="rounded-lg bg-amber-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-800 whitespace-nowrap"
        >
          Integrations
        </Link>
      </div>

      {/* Phase 13: GEO Entity Consistency */}
      <section className="rounded-2xl border border-espresso/10 bg-white/75 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Globe2 className="h-4 w-4 text-primary" />
            <h2 className="font-display text-base font-bold text-espresso">
              GEO Entity Consistency ({geoPassed}/{geoChecks.length} verified checks)
            </h2>
          </div>
          <Link to="/admin/seo/brand" className="text-xs font-bold text-primary hover:underline">
            Edit Brand Settings →
          </Link>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {geoChecks.map((check) => (
            <div
              key={check.key}
              className="rounded-xl border border-espresso/10 bg-white/85 p-3.5 space-y-1"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-espresso">{check.label}</span>
                {check.passed ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Ready
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700">
                    <AlertTriangle className="h-3.5 w-3.5" /> Action Needed
                  </span>
                )}
              </div>
              <p className="text-[11px] font-mono text-foreground/65">{check.value}</p>
              {!check.passed && (
                <p className="text-[11px] text-amber-800">{check.actionHint}</p>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Phase 12: AEO Article Readiness */}
      <section className="rounded-2xl border border-espresso/10 bg-white/75 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" />
            <h2 className="font-display text-base font-bold text-espresso">
              AEO Readiness — Guides &amp; Blog ({articleReports.length})
            </h2>
          </div>
          <Link to="/admin/seo/content" className="text-xs font-bold text-primary hover:underline">
            Content Intelligence →
          </Link>
        </div>

        <div className="space-y-3">
          {articleReports.map((report) => (
            <article
              key={report.slug}
              className="rounded-xl border border-espresso/10 bg-white/85 p-4 space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-espresso">{report.title}</h3>
                  <p className="mt-0.5 font-mono text-[11px] text-foreground/55">
                    {report.url} · {report.readability.wordCount} words · {report.readability.avgWordsPerSentence} words/sentence · Readability: {report.readability.label} (Grade {report.readability.fkGrade})
                  </p>
                </div>
                <span className="rounded-lg bg-espresso/5 px-2.5 py-1 text-xs font-bold text-espresso whitespace-nowrap">
                  {report.passedCount}/{report.totalChecks} checks
                </span>
              </div>

              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {report.checks.map((chk) => (
                  <div
                    key={chk.key}
                    className={`rounded-lg border px-2.5 py-2 text-[11px] ${
                      chk.passed
                        ? "border-emerald-200/80 bg-emerald-50/50 text-emerald-900"
                        : "border-amber-200/80 bg-amber-50/60 text-amber-900"
                    }`}
                  >
                    <div className="flex items-center gap-1 font-bold">
                      {chk.passed ? (
                        <CheckCircle2 className="h-3 w-3 shrink-0" />
                      ) : (
                        <AlertTriangle className="h-3 w-3 shrink-0" />
                      )}
                      <span className="truncate">{chk.label}</span>
                    </div>
                    <p className="mt-0.5 text-[10px] opacity-80">{chk.detail}</p>
                  </div>
                ))}
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Service Entity AEO Readiness */}
      <section className="rounded-2xl border border-espresso/10 bg-white/75 p-5 space-y-3">
        <h2 className="font-display text-base font-bold text-espresso">
          Service Entity &amp; FAQ Readiness ({serviceReports.length} Core Services)
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-espresso/10 bg-sand/40 text-[10px] font-bold uppercase tracking-wider text-espresso/70">
              <tr>
                <th className="px-3 py-2.5">Service Page</th>
                <th className="px-3 py-2.5">Words</th>
                <th className="px-3 py-2.5">FAQs</th>
                <th className="px-3 py-2.5">Image Alt</th>
                <th className="px-3 py-2.5">Readiness</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-espresso/6">
              {serviceReports.map((srv) => (
                <tr key={srv.slug} className="hover:bg-sand/20">
                  <td className="px-3 py-2.5">
                    <div className="font-bold text-espresso">{srv.title}</div>
                    <div className="font-mono text-[10px] text-foreground/55">{srv.url}</div>
                  </td>
                  <td className="px-3 py-2.5 text-foreground/80">{srv.readability.wordCount}</td>
                  <td className="px-3 py-2.5 text-foreground/80">{srv.faqCount}</td>
                  <td className="px-3 py-2.5">
                    {srv.hasImageAlt ? (
                      <span className="font-semibold text-emerald-700">Valid</span>
                    ) : (
                      <span className="font-semibold text-amber-700">Needs alt</span>
                    )}
                  </td>
                  <td className="px-3 py-2.5 font-bold text-espresso">
                    {srv.passedCount}/{srv.totalChecks}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
