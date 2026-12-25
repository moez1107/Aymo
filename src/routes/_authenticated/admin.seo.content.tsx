import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Download,
  GitBranch,
  Link2,
} from "lucide-react";
import { articles } from "@/lib/blog-data";
import { services } from "@/lib/services-data";
import {
  analyzeArticleAeo,
  buildTopicClusters,
  detectKeywordCannibalization,
  suggestInternalLinks,
} from "@/lib/content-intelligence";
import { exportCsv, getFullPublicUrlInventory } from "@/lib/seo-inventory";
import { useBusinessLocations } from "@/lib/seo-store";

export const Route = createFileRoute("/_authenticated/admin/seo/content")({
  component: AdminSeoContentPage,
});

function AdminSeoContentPage() {
  const { locations } = useBusinessLocations();
  const [tab, setTab] = useState<"clusters" | "quality" | "links" | "calendar">("clusters");

  const verifiedLocations = useMemo(
    () => locations.filter((l) => l.verification_status === "verified" && l.is_active),
    [locations],
  );
  const inventory = useMemo(
    () => getFullPublicUrlInventory(verifiedLocations),
    [verifiedLocations],
  );

  const clusters = useMemo(() => buildTopicClusters(articles, services), []);
  const articleReports = useMemo(() => articles.map(analyzeArticleAeo), []);
  const linkSuggestions = useMemo(() => suggestInternalLinks(articles, services), []);
  const cannibalization = useMemo(() => detectKeywordCannibalization(inventory), [inventory]);

  const gapClusters = clusters.filter((c) => c.status === "gap").length;

  function handleExportCsv() {
    exportCsv(
      "aymo-content-intelligence.csv",
      articleReports.map((r) => ({
        title: r.title,
        url: r.url,
        category: r.category,
        published_date: r.date,
        word_count: r.readability.wordCount,
        avg_words_per_sentence: r.readability.avgWordsPerSentence,
        readability_grade: r.readability.fkGrade,
        readability_label: r.readability.label,
        h2_sections: r.sectionCount,
        question_headings: r.questionHeadingCount,
        bullets: r.bulletCount,
        aeo_checks_passed: `${r.passedCount}/${r.totalChecks}`,
      })),
    );
  }

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-espresso/10 pb-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-espresso">
            Content Intelligence &amp; Topic Clusters
          </h1>
          <p className="mt-1 text-xs text-foreground/65">
            Deterministic analysis of published articles, topic-cluster gaps across services, internal linking opportunities, and keyword cannibalization. No content is ever auto-published without admin approval.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-1.5 rounded-lg bg-espresso px-3.5 py-2 text-xs font-semibold text-white hover:bg-cocoa"
        >
          <Download className="h-3.5 w-3.5" /> Export CSV
        </button>
      </div>

      {/* Summary metrics */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-espresso/10 bg-white/75 p-4">
          <div className="text-[11px] font-semibold text-foreground/60">Published Guides</div>
          <div className="mt-1 font-display text-2xl font-extrabold text-espresso">{articles.length}</div>
        </div>
        <div className="rounded-xl border border-espresso/10 bg-white/75 p-4">
          <div className="text-[11px] font-semibold text-foreground/60">Service Clusters With Gaps</div>
          <div className="mt-1 font-display text-2xl font-extrabold text-amber-700">{gapClusters}</div>
        </div>
        <div className="rounded-xl border border-espresso/10 bg-white/75 p-4">
          <div className="text-[11px] font-semibold text-foreground/60">Keyword Overlap Alerts</div>
          <div className="mt-1 font-display text-2xl font-extrabold text-espresso">{cannibalization.length}</div>
        </div>
        <div className="rounded-xl border border-espresso/10 bg-white/75 p-4">
          <div className="text-[11px] font-semibold text-foreground/60">Internal Link Actions</div>
          <div className="mt-1 font-display text-2xl font-extrabold text-primary">{linkSuggestions.length}</div>
        </div>
      </div>

      {/* Cannibalization alert */}
      {cannibalization.length > 0 && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50/85 p-4 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
            <AlertTriangle className="h-4 w-4" /> Keyword Cannibalization Warnings ({cannibalization.length})
          </div>
          <ul className="space-y-1.5 text-xs text-amber-900">
            {cannibalization.map((w) => (
              <li key={w.keyword}>
                <strong>&ldquo;{w.keyword}&rdquo;</strong> shared by{" "}
                <span className="font-mono">{w.urls.join(", ")}</span> — {w.reason}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            ["clusters", "Topic Clusters", GitBranch],
            ["quality", "Quality & Readability", BookOpen],
            ["links", "Internal Link Map", Link2],
            ["calendar", "Editorial Plan", CalendarDays],
          ] as const
        ).map(([key, label, Icon]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              tab === key
                ? "bg-espresso text-white"
                : "border border-espresso/15 bg-white/80 text-espresso hover:bg-white"
            }`}
          >
            <Icon className="h-3.5 w-3.5" /> {label}
          </button>
        ))}
      </div>

      {tab === "clusters" && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {clusters.map((cluster) => (
            <div key={cluster.serviceSlug} className="rounded-2xl border border-espresso/10 bg-white/75 p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-espresso">{cluster.serviceTitle}</h2>
                  <div className="font-mono text-[10px] text-foreground/55">{cluster.serviceUrl}</div>
                </div>
                <span
                  className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                    cluster.status === "strong"
                      ? "bg-emerald-100 text-emerald-800"
                      : cluster.status === "developing"
                        ? "bg-sky-100 text-sky-800"
                        : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {cluster.status}
                </span>
              </div>
              {cluster.articles.length === 0 ? (
                <p className="text-xs text-foreground/60">
                  No supporting blog guide yet. Adding 1–2 practical, human-reviewed guides can strengthen topical authority for this service.
                </p>
              ) : (
                <ul className="space-y-1.5 text-xs">
                  {cluster.articles.map((a) => (
                    <li key={a.slug} className="flex items-center gap-1.5 text-espresso">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      <Link to="/blog/$slug" params={{ slug: a.slug }} className="truncate hover:text-primary hover:underline">
                        {a.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === "quality" && (
        <div className="overflow-x-auto rounded-2xl border border-espresso/10 bg-white">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-espresso/10 bg-sand/40 text-[10px] font-bold uppercase tracking-wider text-espresso/70">
              <tr>
                <th className="px-4 py-3">Article</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Words</th>
                <th className="px-4 py-3">Readability</th>
                <th className="px-4 py-3">H2 / Q-H2</th>
                <th className="px-4 py-3">AEO Checks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-espresso/6">
              {articleReports.map((r) => (
                <tr key={r.slug} className="hover:bg-sand/20">
                  <td className="px-4 py-3">
                    <div className="font-bold text-espresso">{r.title}</div>
                    <div className="font-mono text-[10px] text-foreground/55">{r.url}</div>
                  </td>
                  <td className="px-4 py-3 text-foreground/75">{r.category}</td>
                  <td className="px-4 py-3 text-foreground/80">{r.readability.wordCount}</td>
                  <td className="px-4 py-3 text-foreground/80">
                    {r.readability.label} (Gr {r.readability.fkGrade})
                  </td>
                  <td className="px-4 py-3 text-foreground/80">
                    {r.sectionCount} / {r.questionHeadingCount}
                  </td>
                  <td className="px-4 py-3 font-bold text-espresso">
                    {r.passedCount}/{r.totalChecks}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "links" && (
        <div className="overflow-x-auto rounded-2xl border border-espresso/10 bg-white">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-espresso/10 bg-sand/40 text-[10px] font-bold uppercase tracking-wider text-espresso/70">
              <tr>
                <th className="px-4 py-3">From URL</th>
                <th className="px-4 py-3">To URL</th>
                <th className="px-4 py-3">Anchor Suggestion</th>
                <th className="px-4 py-3">Rationale</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-espresso/6">
              {linkSuggestions.map((item, idx) => (
                <tr key={`${item.fromUrl}-${item.toUrl}-${idx}`} className="hover:bg-sand/20">
                  <td className="px-4 py-3 font-mono text-[11px] text-espresso">{item.fromUrl}</td>
                  <td className="px-4 py-3 font-mono text-[11px] text-primary">{item.toUrl}</td>
                  <td className="px-4 py-3 font-semibold text-espresso">{item.anchorText}</td>
                  <td className="px-4 py-3 text-foreground/70">{item.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "calendar" && (
        <div className="rounded-2xl border border-espresso/10 bg-white/75 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-espresso">
                Editorial Calendar &amp; Service Cluster Gaps
              </h2>
              <p className="text-xs text-foreground/65">
                Suggested topics derived strictly from services that currently have zero supporting guides. Drafts always require manual writing, fact-checking, and admin approval in{" "}
                <Link to="/admin/blog" className="font-semibold text-primary hover:underline">
                  Blog Posts
                </Link>
                .
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            {clusters
              .filter((c) => c.status === "gap")
              .map((gap) => (
                <div
                  key={gap.serviceSlug}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-espresso/10 bg-white p-3.5"
                >
                  <div>
                    <div className="text-xs font-bold text-espresso">
                      Planned topic idea: Practical guide for {gap.serviceTitle}
                    </div>
                    <div className="mt-0.5 text-[11px] text-foreground/60">
                      Target cluster: <span className="font-mono">{gap.serviceUrl}</span> · Status: Awaiting human brief &amp; approval
                    </div>
                  </div>
                  <Link
                    to="/admin/blog"
                    className="rounded-lg border border-espresso/15 bg-sand/40 px-3 py-1.5 text-xs font-semibold text-espresso hover:bg-sand/70"
                  >
                    Open Blog Manager
                  </Link>
                </div>
              ))}
            {gapClusters === 0 && (
              <p className="text-xs font-semibold text-emerald-700">
                Every core service currently has at least one supporting guide.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
