import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BookOpen, Compass, FileText, HelpCircle, Layers, MapPin, MessageSquareQuote } from "lucide-react";
import { PageHero, Reveal, SiteFooter, SiteHeader } from "@/components/site";
import { JsonLd } from "@/components/seo/JsonLd";
import { Button } from "@/components/ui/button";
import { articles, getBlogCategories } from "@/lib/blog-data";
import { services } from "@/lib/services-data";
import { buildAbsoluteUrl } from "@/lib/seo-inventory";
import { buildBreadcrumbSchema, buildWebPageSchema } from "@/lib/schema-engine";

export const Route = createFileRoute("/resources")({
  head: () => {
    const title = "Resources Hub — Guides, Playbooks & Tools | AYMO";
    const description =
      "Explore AYMO's organized library of practical growth guides, topic archives, service frameworks, FAQs, and directory resources.";
    const canonical = buildAbsoluteUrl("/resources");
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
  component: ResourcesPage,
});

function ResourcesPage() {
  const categories = getBlogCategories();

  const schemas = [
    buildWebPageSchema({
      path: "/resources",
      title: "Resources Hub — Guides, Playbooks & Tools | AYMO",
      description:
        "Organized hub of AYMO's growth guides, topic archives, service playbooks, FAQs, and public directory.",
      type: "CollectionPage",
    }),
    buildBreadcrumbSchema([
      { name: "Home", path: "/" },
      { name: "Resources", path: "/resources" },
    ]),
  ];

  const primaryHubs = [
    {
      icon: BookOpen,
      title: "Growth Guides & Playbooks",
      description: `Deep-dive operational blueprints across ROAS auditing, lead funnels, site speed, and e-commerce scaling (${articles.length} guides).`,
      to: "/guides" as const,
      cta: "Browse guides",
    },
    {
      icon: FileText,
      title: "Blog & Insights",
      description: `Short, practical articles grouped across ${categories.length} core growth topics to support day-to-day business decisions.`,
      to: "/blog" as const,
      cta: "Read articles",
    },
    {
      icon: Layers,
      title: "Service Frameworks",
      description: `Transparent scope breakdowns, deliverables, and processes for all ${services.length} AYMO digital engineering and growth services.`,
      to: "/services" as const,
      cta: "Explore services",
    },
    {
      icon: HelpCircle,
      title: "Frequently Asked Questions",
      description: "Direct answers on asset ownership, realistic SEO expectations, reporting standards, and how projects kick off.",
      to: "/faq" as const,
      cta: "View FAQs",
    },
    {
      icon: MessageSquareQuote,
      title: "Client Reviews",
      description: "Verified client feedback published directly from AYMO's review records—no fabricated ratings or unverified quotes.",
      to: "/reviews" as const,
      cta: "Read reviews",
    },
    {
      icon: MapPin,
      title: "Locations & Service Areas",
      description: "Verified operational locations and regional service coverage kept accurate without fake branch listings.",
      to: "/locations" as const,
      cta: "View locations",
    },
  ];

  return (
    <main className="overflow-x-clip bg-transparent text-foreground">
      <JsonLd data={schemas} />
      <SiteHeader />

      <PageHero
        eyebrow="Knowledge Library"
        title="Practical business"
        highlight="resources."
        text="Everything you need to evaluate digital strategy, technical SEO, paid acquisition, and custom software—organized honestly with zero filler."
      />

      <section className="page-shell py-16">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {primaryHubs.map((hub, idx) => {
            const Icon = hub.icon;
            return (
              <Reveal key={hub.title} delay={(idx % 3) * 80}>
                <div className="ios-glass-card flex h-full flex-col rounded-2xl p-6">
                  <div className="grid size-11 place-items-center rounded-xl bg-primary/10 text-primary">
                    <Icon className="size-5" />
                  </div>
                  <h2 className="mt-4 font-display text-lg font-extrabold text-espresso">
                    {hub.title}
                  </h2>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">
                    {hub.description}
                  </p>
                  <Link
                    to={hub.to}
                    className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline"
                  >
                    {hub.cta} <ArrowRight className="size-3.5" />
                  </Link>
                </div>
              </Reveal>
            );
          })}
        </div>
      </section>

      <section className="border-t border-border bg-muted/30">
        <div className="page-shell py-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow">Browse By Topic</p>
              <h2 className="mt-2 font-display text-2xl font-extrabold text-espresso sm:text-3xl">
                Article categories
              </h2>
            </div>
            <Link to="/sitemap" className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline">
              <Compass className="size-3.5" /> Full HTML sitemap
            </Link>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((cat) => (
              <Link
                key={cat.slug}
                to="/blog/category/$slug"
                params={{ slug: cat.slug }}
                className="group rounded-xl border border-border bg-card p-5 transition-colors hover:border-primary/40"
              >
                <p className="text-xs font-semibold text-primary">
                  {cat.count} {cat.count === 1 ? "guide" : "guides"}
                </p>
                <h3 className="mt-1 font-display text-base font-extrabold text-espresso group-hover:text-primary transition-colors">
                  {cat.name}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                  {cat.description}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="page-shell py-16 text-center">
        <h2 className="font-display text-2xl font-extrabold text-espresso">
          Want a practical walkthrough for your business?
        </h2>
        <p className="mx-auto mt-2 max-w-xl text-sm text-muted-foreground">
          Share your website or current growth bottleneck and we&apos;ll point you to the highest-impact steps first.
        </p>
        <Button asChild variant="hero" className="mt-6">
          <Link to="/contact">
            Start a Conversation <ArrowRight className="size-4" />
          </Link>
        </Button>
      </section>

      <SiteFooter />
    </main>
  );
}
