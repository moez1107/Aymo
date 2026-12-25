import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { CheckCircle2, Download, Image as ImageIcon, AlertTriangle } from "lucide-react";
import { analyzeImageAsset } from "@/lib/content-intelligence";
import { exportCsv, getFullPublicUrlInventory } from "@/lib/seo-inventory";

interface MediaAssetRow {
  pageUrl: string;
  pageType: string;
  loc: string;
  filename: string;
  title: string;
  alt: string;
  isModernFormat: boolean;
  issues: string[];
}

export const Route = createFileRoute("/_authenticated/admin/seo/media")({
  component: AdminSeoMediaPage,
});

function AdminSeoMediaPage() {
  const [filter, setFilter] = useState<"all" | "issues" | "format">("all");

  const assets = useMemo<MediaAssetRow[]>(() => {
    const inventory = getFullPublicUrlInventory([]);
    const rows: MediaAssetRow[] = [];
    for (const item of inventory) {
      for (const img of item.images ?? []) {
        const analysis = analyzeImageAsset(img.loc, img.alt, img.title);
        rows.push({
          pageUrl: item.url,
          pageType: item.pageType,
          loc: analysis.loc,
          filename: analysis.filename,
          title: img.title,
          alt: img.alt,
          isModernFormat: analysis.isModernFormat,
          issues: analysis.allIssues,
        });
      }
    }
    return rows;
  }, []);

  const issueCount = assets.filter((a) => a.issues.length > 0).length;
  const legacyFormatCount = assets.filter((a) => !a.isModernFormat).length;
  const shown =
    filter === "issues"
      ? assets.filter((a) => a.issues.length > 0)
      : filter === "format"
        ? assets.filter((a) => !a.isModernFormat)
        : assets;

  function handleExport() {
    exportCsv(
      "aymo-media-seo-audit.csv",
      assets.map((a) => ({
        page_url: a.pageUrl,
        page_type: a.pageType,
        image_url: a.loc,
        filename: a.filename,
        modern_format: a.isModernFormat ? "yes" : "consider_webp",
        title: a.title,
        alt_text: a.alt,
        issues: a.issues.join("; ") || "OK",
      })),
    );
  }

  return (
    <div className="space-y-5 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-black text-espresso">Media, Format &amp; Alt-Text Audit</h1>
          <p className="text-xs text-muted-foreground">
            Deterministic inspection of indexed public images: HTTPS, descriptive filenames, WebP/AVIF format readiness, titles, and accessible alt text (no keyword stuffing).
          </p>
        </div>
        <button
          type="button"
          onClick={handleExport}
          className="inline-flex items-center gap-1.5 rounded-xl border border-espresso/15 bg-white px-3.5 py-2 text-xs font-bold text-espresso hover:bg-sand/40 transition"
        >
          <Download className="size-3.5" /> Export CSV
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-espresso/10 bg-white p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Indexed Assets</p>
          <p className="mt-1 font-display text-2xl font-black text-espresso">{assets.length}</p>
        </div>
        <div className="rounded-2xl border border-espresso/10 bg-white p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Passing All Checks</p>
          <p className="mt-1 font-display text-2xl font-black text-emerald-700">{assets.length - issueCount}</p>
        </div>
        <div className="rounded-2xl border border-espresso/10 bg-white p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Non-WebP / AVIF Hints</p>
          <p className="mt-1 font-display text-2xl font-black text-sky-700">{legacyFormatCount}</p>
        </div>
        <div className="rounded-2xl border border-espresso/10 bg-white p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Flagged Issues</p>
          <p className="mt-1 font-display text-2xl font-black text-amber-700">{issueCount}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setFilter("all")}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
            filter === "all" ? "bg-espresso text-white" : "border border-espresso/15 bg-white text-espresso"
          }`}
        >
          All Assets ({assets.length})
        </button>
        <button
          type="button"
          onClick={() => setFilter("issues")}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
            filter === "issues" ? "bg-espresso text-white" : "border border-espresso/15 bg-white text-espresso"
          }`}
        >
          Issues Only ({issueCount})
        </button>
        <button
          type="button"
          onClick={() => setFilter("format")}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
            filter === "format" ? "bg-espresso text-white" : "border border-espresso/15 bg-white text-espresso"
          }`}
        >
          WebP Hints ({legacyFormatCount})
        </button>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-espresso/10 bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-espresso/10 bg-sand/40 text-[10px] font-bold uppercase tracking-wider text-espresso/70">
            <tr>
              <th className="px-4 py-3">Page</th>
              <th className="px-4 py-3">Asset / Filename</th>
              <th className="px-4 py-3">Alt Text</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-espresso/6">
            {shown.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-muted-foreground">
                  No flagged media assets for this filter.
                </td>
              </tr>
            ) : (
              shown.map((row) => (
                <tr key={`${row.pageUrl}-${row.loc}`} className="hover:bg-sand/20">
                  <td className="px-4 py-3 font-mono text-[11px] font-semibold text-espresso whitespace-nowrap">
                    {row.pageUrl}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2 max-w-xs">
                      <ImageIcon className="size-3.5 shrink-0 text-muted-foreground" />
                      <a
                        href={row.loc}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="truncate text-primary hover:underline"
                        title={row.loc}
                      >
                        {row.filename}
                      </a>
                    </div>
                  </td>
                  <td className="px-4 py-3 max-w-sm text-foreground/80">{row.alt || "—"}</td>
                  <td className="px-4 py-3">
                    {row.issues.length === 0 ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 whitespace-nowrap">
                        <CheckCircle2 className="size-3.5" /> Valid
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                        <AlertTriangle className="size-3.5 shrink-0" /> {row.issues.join(" · ")}
                      </span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
