import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, CheckCircle2, Clock3 } from "lucide-react";
import { PageHero, Reveal, SiteFooter, SiteHeader } from "@/components/site";
import { JsonLd } from "@/components/seo/JsonLd";
import { Button } from "@/components/ui/button";
import { articles, slugifyCategory } from "@/lib/blog-data";
import { buildAbsoluteUrl } from "@/lib/seo-inventory";
import { buildBreadcrumbSchema, buildWebPageSchema } from "@/lib/schema-engine";

export const Route = createFileRoute("/guides")({
  head: () => {
    const title = "Growth Guides & Playbooks | AYMO";
    const description =
      "Step-by-step playbooks covering honest ROAS measurement, real estate qualification funnels, Core Web Vitals speed fixes, and 90-day e-commerce scaling.";
    const canonical = buildAbsoluteUrl("/guides");
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { property: "og:url", content: canonical },
        { property: "og:image", content: articles[0]?.image || buildAbsoluteUrl("/aymo-logo.png") },
        { name: "twitter:card", content: "summary_large_image" },
      ],
      links: [{ rel: "canonical", href: canonical }],
    };
  },
  component: GuidesPage,
});

function GuidesPage() {
  const schemas = [
    buildWebPageSchema({
      path: "/guides",
      title: "Growth Guides & Playbooks | AYMO",
      description:
        "Structured digital marketing, technical SEO, and e-commerce growth playbooks authored by AYMO.",
      type: "CollectionPage",
    }),
    buildBreadcrumbSchema([
      { name: "Home", path: "/" },
      { name: "Resources", path: "/resources" },
      { name: "Guides", path: "/guides" },
    ]),
  ];

  return (
    <main className="overflow-x-clip bg-transparent text-foreground">
      <JsonLd data={schemas} />
      <SiteHeader />

      <PageHero
        eyebrow="Step-by-Step Playbooks"
        title="Actionable growth"
        highlight="guides."
        text="In-depth operational frameworks written for founders and teams who want real clarity instead of surface-level marketing advice."
      />

      <section className="page-shell space-y-6 py-16">
        {articles.map((guide, idx) => {
          const catSlug = slugifyCategory(guide.category);
          return (
            <Reveal key={guide.slug} delay={idx * 60}>
              <article className="ios-glass-card overflow-hidden rounded-2xl grid gap-0 md:grid-cols-[320px_1fr]">
                <Link to="/blog/$slug" params={{ slug: guide.slug }} className="block bg-muted">
                  <img
                    src={guide.image}
                    alt={guide.imageAlt}
                    width={1200}
                    height={800}
                    loading="lazy"
                    className="h-56 w-full object-cover md:h-full"
                  />
                </Link>
                <div className="flex flex-col p-6 md:p-8">
                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <Link
                      to="/blog/category/$slug"
                      params={{ slug: catSlug }}
                      className="font-bold uppercase tracking-wider text-primary hover:underline"
                    >
                      {guide.category}
                    </Link>
                    <span className="inline-flex items-center gap-1 text-muted-foreground">
                      <Clock3 className="size-3.5" /> {guide.readTime}
                    </span>
                    <span className="text-muted-foreground">Updated {guide.date}</span>
                  </div>

                  <h2 className="mt-3 font-display text-xl font-extrabold text-espresso sm:text-2xl">
                    <Link to="/blog/$slug" params={{ slug: guide.slug }} className="hover:text-primary transition-colors">
                      {guide.title}
                    </Link>
                  </h2>

                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {guide.summary}
                  </p>

                  <div className="mt-4 grid gap-2 sm:grid-cols-2">
                    {guide.sections.slice(0, 4).map((sec) => (
                      <div key={sec.heading} className="flex items-start gap-2 text-xs text-foreground/80">
                        <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-primary" />
                        <span>{sec.heading}</span>
                      </div>
                    ))}
                  </div>

                  <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                    <Link
                      to="/services/$service"
                      params={{ service: guide.serviceSlug }}
                      className="text-xs font-semibold text-muted-foreground hover:text-primary"
                    >
                      Related service: {guide.serviceName}
                    </Link>
                    <Button asChild size="sm" variant="hero">
                      <Link to="/blog/$slug" params={{ slug: guide.slug }}>
                        Read full playbook <ArrowRight className="size-3.5" />
                      </Link>
                    </Button>
                  </div>
                </div>
              </article>
            </Reveal>
          );
        })}
      </section>

      <SiteFooter />
    </main>
  );
}
