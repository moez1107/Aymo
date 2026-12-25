import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { PageHero, SiteFooter, SiteHeader } from "@/components/site";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildAbsoluteUrl, getFullPublicUrlInventory } from "@/lib/seo-inventory";
import { buildBreadcrumbSchema, buildWebPageSchema } from "@/lib/schema-engine";
import { useBusinessLocations } from "@/lib/seo-store";

export const Route = createFileRoute("/sitemap")({
  head: () => {
    const title = "HTML Sitemap — Public Directory | AYMO";
    const description =
      "Organized directory of all verified, indexable public pages on AYMO.";
    const canonical = buildAbsoluteUrl("/sitemap");
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { property: "og:url", content: canonical },
        { property: "og:image", content: buildAbsoluteUrl("/aymo-logo.png") },
        { name: "twitter:card", content: "summary_large_image" },
      ],
      links: [{ rel: "canonical", href: canonical }],
    };
  },
  component: HtmlSitemapPage,
});

function HtmlSitemapPage() {
  const { locations } = useBusinessLocations({ onlyVerified: true });
  const inventory = getFullPublicUrlInventory(locations).filter((p) => p.indexable);

  const groups = [
    { label: "Core Pages", items: inventory.filter((i) => ["homepage", "about", "team", "portfolio", "review", "contact", "faq", "sitemap"].includes(i.pageType)) },
    { label: "Services", items: inventory.filter((i) => i.pageType === "service") },
    { label: "Industries", items: inventory.filter((i) => i.pageType === "industry") },
    { label: "Locations (Verified Only)", items: inventory.filter((i) => i.pageType === "location") },
    { label: "Resources & Guides", items: inventory.filter((i) => i.pageType === "resource") },
    { label: "Blog & Topic Archives", items: inventory.filter((i) => i.pageType === "blog") },
    { label: "Legal & Policies", items: inventory.filter((i) => i.pageType === "legal") },
  ].filter((g) => g.items.length > 0);

  const schemas = [
    buildWebPageSchema({
      path: "/sitemap",
      title: "HTML Sitemap | AYMO",
      description: "Directory of all verified public pages on AYMO.",
    }),
    buildBreadcrumbSchema([
      { name: "Home", path: "/" },
      { name: "HTML Sitemap", path: "/sitemap" },
    ]),
  ];

  return (
    <main className="overflow-x-clip bg-transparent text-foreground">
      <JsonLd data={schemas} />
      <SiteHeader />

      <PageHero
        eyebrow="Directory"
        title="HTML"
        highlight="Sitemap"
        text="Every canonical, indexable public page on AYMO. Private portals and admin tools are strictly excluded."
      />

      <section className="page-shell py-16">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {groups.map((group) => (
            <div key={group.label} className="ios-glass-card rounded-2xl p-6">
              <h2 className="font-display text-base font-extrabold text-espresso border-b border-espresso/10 pb-2.5">
                {group.label}
              </h2>
              <ul className="mt-3 space-y-2">
                {group.items.map((item) => (
                  <li key={item.url}>
                    <Link
                      to={item.url}
                      className="group flex items-center justify-between gap-2 text-xs font-semibold text-foreground/80 hover:text-primary transition-colors"
                    >
                      <span className="truncate">{item.title.replace(/\s*\|\s*AYMO.*$/, "")}</span>
                      <ArrowRight className="size-3 shrink-0 opacity-40 group-hover:opacity-100" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
