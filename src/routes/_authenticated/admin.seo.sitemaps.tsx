import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Download, ExternalLink, Search } from "lucide-react";
import { exportCsv, getFullPublicUrlInventory } from "@/lib/seo-inventory";
import { useBusinessLocations } from "@/lib/seo-store";

export const Route = createFileRoute("/_authenticated/admin/seo/sitemaps")({
  component: AdminSeoSitemapsPage,
});

function AdminSeoSitemapsPage() {
  const [query, setQuery] = useState("");
  const { locations } = useBusinessLocations();
  const verified = useMemo(
    () => locations.filter((l) => l.verification_status === "verified" && l.is_active),
    [locations],
  );
  const inventory = useMemo(() => getFullPublicUrlInventory(verified), [verified]);

  const filtered = inventory.filter(
    (item) =>
      !query.trim() ||
      item.url.toLowerCase().includes(query.toLowerCase()) ||
      item.title.toLowerCase().includes(query.toLowerCase()) ||
      item.pageType.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-espresso/10 pb-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-espresso">
            Sitemaps &amp; URL Inventory
          </h1>
          <p className="mt-1 text-xs text-foreground/65">
            Live XML sitemaps and technical discovery resources include only canonical, indexable public URLs. Private portals and admin pages are strictly excluded.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            exportCsv(
              "aymo-url-inventory.csv",
              inventory.map((i) => ({
                url: i.url,
                page_type: i.pageType,
                parent_page: i.parentPath,
                canonical: i.canonical,
                indexable: i.indexable,
                in_sitemap: i.includeInSitemap,
                intent: i.searchIntent,
                primary_keyword: i.primaryKeyword,
                internal_links: i.internalLinksCount,
                last_modified: i.lastModified,
              })),
            )
          }
          className="inline-flex items-center gap-1.5 rounded-lg bg-espresso px-3 py-2 text-xs font-semibold text-white hover:bg-cocoa"
        >
          <Download className="h-3.5 w-3.5" /> Export Inventory CSV
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {[
          { label: "XML Sitemap", href: "/sitemap.xml", desc: "Canonical indexable public URLs" },
          { label: "Image Sitemap", href: "/sitemap-images.xml", desc: "Key public image assets" },
          { label: "robots.txt", href: "/robots.txt", desc: "Crawl rules & private path blocks" },
          { label: "llms.txt", href: "/llms.txt", desc: "Factual AI discovery index" },
          { label: "humans.txt", href: "/humans.txt", desc: "Team & site technology note" },
          { label: "security.txt", href: "/.well-known/security.txt", desc: "RFC 9116 security contact" },
        ].map((ep) => (
          <a
            key={ep.href}
            href={ep.href}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-2xl border border-espresso/10 bg-white/75 p-4 hover:border-primary/40 transition-colors flex items-center justify-between gap-2"
          >
            <div>
              <div className="text-xs font-bold text-espresso">{ep.label}</div>
              <div className="text-[11px] text-foreground/60">{ep.desc}</div>
            </div>
            <ExternalLink className="h-4 w-4 shrink-0 text-primary" />
          </a>
        ))}
      </div>

      <div className="relative max-w-sm">
        <Search className="h-4 w-4 text-foreground/40 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter URL, title, or page type…"
          className="w-full rounded-lg border border-espresso/15 bg-white/85 pl-9 pr-3 py-2 text-xs outline-none focus:border-cocoa/60"
        />
      </div>

      <div className="overflow-x-auto rounded-2xl border border-espresso/10 bg-white/70 backdrop-blur-md">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-espresso/10 bg-sand/40 text-[11px] uppercase tracking-wider text-espresso/70">
            <tr>
              <th className="px-4 py-2.5">URL</th>
              <th className="px-3 py-2.5">Type</th>
              <th className="px-3 py-2.5">Intent</th>
              <th className="px-3 py-2.5">Indexable</th>
              <th className="px-3 py-2.5">Sitemap</th>
              <th className="px-3 py-2.5">Last Mod</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-espresso/5">
            {filtered.map((item) => (
              <tr key={item.url} className="hover:bg-white/60">
                <td className="px-4 py-2.5 font-mono text-[11px] font-semibold text-espresso">{item.url}</td>
                <td className="px-3 py-2.5 capitalize">{item.pageType}</td>
                <td className="px-3 py-2.5 capitalize text-foreground/70">{item.searchIntent}</td>
                <td className="px-3 py-2.5 text-emerald-700 font-semibold">{item.indexable ? "Yes" : "No"}</td>
                <td className="px-3 py-2.5">{item.includeInSitemap ? "Included" : "Excluded"}</td>
                <td className="px-3 py-2.5 text-foreground/60">{item.lastModified}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
