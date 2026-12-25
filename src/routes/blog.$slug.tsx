import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowRight, Check, Clock3, ExternalLink, Globe2, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SiteFooter, SiteHeader } from "@/components/site";
import { JsonLd } from "@/components/seo/JsonLd";
import { articleBySlug, articles, slugifyCategory } from "@/lib/blog-data";
import { slugifyHeading } from "@/lib/content-intelligence";
import { buildAbsoluteUrl } from "@/lib/seo-inventory";
import {
  buildArticleSchema,
  buildBreadcrumbSchema,
  buildFaqSchema,
  buildWebPageSchema,
} from "@/lib/schema-engine";

export const Route = createFileRoute("/blog/$slug")({
  loader: ({ params }) => {
    const article = articleBySlug(params.slug);
    if (!article) throw notFound();
    return article;
  },
  head: ({ loaderData, params }) => {
    const title = loaderData
      ? loaderData.metaTitle || `${loaderData.title} | AYMO`
      : "Article not found | AYMO";
    const description = loaderData?.metaDescription ?? loaderData?.summary ?? "AYMO marketing and growth guide.";
    const canonical = buildAbsoluteUrl(loaderData ? `/blog/${loaderData.slug}` : `/blog/${params.slug}`);
    const ogImage = loaderData?.image || buildAbsoluteUrl("/aymo-logo.png");
    const ogLocale = loaderData?.language === "ur-Latn" ? "ur_PK" : "en_GB";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "article" },
        { property: "og:locale", content: ogLocale },
        { property: "og:url", content: canonical },
        { property: "og:image", content: ogImage },
        { name: "twitter:card", content: "summary_large_image" },
      ],
      links: [{ rel: "canonical", href: canonical }],
    };
  },
  component: ArticlePage,
});

function ArticlePage() {
  const article = Route.useLoaderData();
  const catSlug = slugifyCategory(article.category);
  const explicitRelated = (article.relatedSlugs ?? [])
    .map((slug) => articleBySlug(slug))
    .filter((item): item is NonNullable<typeof item> => Boolean(item && item.slug !== article.slug));
  const sameCategory = articles.filter(
    (item) =>
      item.slug !== article.slug &&
      item.category === article.category &&
      !explicitRelated.some((r) => r.slug === item.slug),
  );
  const sameService = articles.filter(
    (item) =>
      item.slug !== article.slug &&
      item.serviceSlug === article.serviceSlug &&
      !explicitRelated.some((r) => r.slug === item.slug) &&
      !sameCategory.some((r) => r.slug === item.slug),
  );
  const fallbackOthers = articles.filter(
    (item) =>
      item.slug !== article.slug &&
      !explicitRelated.some((r) => r.slug === item.slug) &&
      !sameCategory.some((r) => r.slug === item.slug) &&
      !sameService.some((r) => r.slug === item.slug),
  );
  const related = [...explicitRelated, ...sameCategory, ...sameService, ...fallbackOthers].slice(0, 3);
  const isRomanUrdu = article.language === "ur-Latn";
  const faqSchema = article.faqs?.length ? buildFaqSchema(article.faqs) : null;

  const schemas = [
    buildWebPageSchema({
      path: `/blog/${article.slug}`,
      title: article.metaTitle || `${article.title} | AYMO`,
      description: article.metaDescription || article.summary,
    }),
    buildArticleSchema({
      title: article.title,
      description: article.metaDescription || article.summary,
      path: `/blog/${article.slug}`,
      image: article.image,
      datePublished: article.isoDate || article.date,
      dateModified: article.isoDate || article.date,
      ...(article.authorName ? { authorName: article.authorName } : {}),
      ...(article.authorRole ? { authorRole: article.authorRole } : {}),
      ...(article.authorSlug ? { authorPath: `/directors/${article.authorSlug}` } : {}),
      articleSection: article.category,
      inLanguage: article.language || "en-GB",
    }),
    buildBreadcrumbSchema([
      { name: "Home", path: "/" },
      { name: "Blog", path: "/blog" },
      { name: article.category, path: `/blog/category/${catSlug}` },
      { name: article.title, path: `/blog/${article.slug}` },
    ]),
    ...(faqSchema ? [faqSchema] : []),
  ];

  return (
    <main className="overflow-x-clip bg-transparent text-foreground">
      <JsonLd data={schemas} />
      <SiteHeader />
      <article lang={isRomanUrdu ? "ur-Latn" : "en"}>
        <header className="article-hero">
          <div className="page-shell max-w-4xl py-16">
            <nav aria-label="Breadcrumb" className="text-xs text-muted-foreground">
              <Link to="/" className="hover:text-primary">Home</Link>
              {" / "}
              <Link to="/blog" className="hover:text-primary">Blog</Link>
              {" / "}
              <Link to="/blog/category/$slug" params={{ slug: catSlug }} className="hover:text-primary">
                {article.category}
              </Link>
            </nav>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <p className="eyebrow">
                <Link to="/blog/category/$slug" params={{ slug: catSlug }} className="hover:underline">
                  {article.category}
                </Link>
              </p>
              {isRomanUrdu && (
                <span className="inline-flex items-center gap-1 rounded-full border border-primary/25 bg-primary/10 px-2.5 py-0.5 text-[11px] font-bold text-primary">
                  <Globe2 className="size-3" /> Roman Urdu
                </span>
              )}
            </div>
            <h1 className="mt-4 font-display text-4xl font-extrabold leading-tight sm:text-5xl">
              {article.title}
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-7 text-muted-foreground">
              {article.summary}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <Clock3 className="size-4" />
                {article.readTime} · {article.date}
              </span>
              {article.authorName && (
                <span className="flex items-center gap-1.5">
                  <UserRound className="size-4" />
                  By{" "}
                  {article.authorSlug ? (
                    <Link
                      to="/directors/$slug"
                      params={{ slug: article.authorSlug }}
                      className="font-semibold text-foreground hover:text-primary hover:underline"
                    >
                      {article.authorName}
                    </Link>
                  ) : (
                    <strong className="font-semibold text-foreground">{article.authorName}</strong>
                  )}
                  {article.authorRole ? ` · ${article.authorRole}` : ""}
                </span>
              )}
            </div>
          </div>
        </header>

        <div className="page-shell max-w-4xl pb-20">
          <img
            className="article-cover"
            src={article.image}
            alt={article.imageAlt}
            width={1200}
            height={800}
          />
          <div className="article-copy">
            <div className="mb-8 rounded-2xl border border-primary/20 bg-primary/5 p-5 sm:p-6">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-primary">
                {isRomanUrdu ? "Quick Answer / Khulasa" : "Quick Answer / Summary"}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-foreground">
                {article.summary}
              </p>
              <p className="mt-3 text-xs text-muted-foreground">
                Published by AYMO DIGITAL · Updated {article.date} · Topic:{" "}
                <Link to="/blog/category/$slug" params={{ slug: catSlug }} className="font-semibold text-primary hover:underline">
                  {article.category}
                </Link>
              </p>
            </div>
            {article.sections.length >= 2 && (
              <nav
                aria-label="Table of contents"
                className="mb-8 rounded-2xl border border-border bg-card/70 p-5"
              >
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground">
                  {isRomanUrdu ? "Is guide mein kya hai" : "In this guide"}
                </p>
                <ol className="mt-3 space-y-1.5 text-sm">
                  {article.sections.map((section, idx) => {
                    const anchor = slugifyHeading(section.heading) || `section-${idx + 1}`;
                    return (
                      <li key={anchor}>
                        <a
                          href={`#${anchor}`}
                          className="font-semibold text-foreground/85 hover:text-primary hover:underline"
                        >
                          {idx + 1}. {section.heading}
                        </a>
                      </li>
                    );
                  })}
                  {article.faqs?.length ? (
                    <li>
                      <a
                        href="#frequently-asked-questions"
                        className="font-semibold text-foreground/85 hover:text-primary hover:underline"
                      >
                        {article.sections.length + 1}. {isRomanUrdu ? "Aksar Poochay Jane Walay Sawalat (FAQs)" : "Frequently Asked Questions"}
                      </a>
                    </li>
                  ) : null}
                </ol>
              </nav>
            )}
            <p className="article-intro">{article.intro}</p>
            {article.sections.map((section, idx) => {
              const anchor = slugifyHeading(section.heading) || `section-${idx + 1}`;
              return (
                <section key={section.heading} id={anchor} className="scroll-mt-24">
                  <h2>{section.heading}</h2>
                  {section.paragraphs.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                  {section.points && (
                    <ul>
                      {section.points.map((point) => (
                        <li key={point}>
                          <Check />
                          {point}
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              );
            })}

            {article.faqs && article.faqs.length > 0 && (
              <section id="frequently-asked-questions" className="scroll-mt-24 mt-12">
                <h2>
                  {isRomanUrdu
                    ? "Aksar Poochay Jane Walay Sawalat (FAQs)"
                    : "Frequently Asked Questions"}
                </h2>
                <div className="mt-4 space-y-3">
                  {article.faqs.map((faq) => (
                    <details key={faq.question} className="faq-item">
                      <summary>{faq.question}</summary>
                      <p>{faq.answer}</p>
                    </details>
                  ))}
                </div>
              </section>
            )}

            {article.sources && article.sources.length > 0 && (
              <section className="mt-10 rounded-xl border border-border bg-muted/30 p-5">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground">
                  {isRomanUrdu ? "References Aur Official Sources" : "References & Official Sources"}
                </p>
                <ul className="mt-3 space-y-2 text-xs">
                  {article.sources.map((src) => (
                    <li key={src.url} className="flex items-start gap-2">
                      <ExternalLink className="mt-0.5 size-3.5 shrink-0 text-primary" />
                      <a
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-foreground/85 hover:text-primary hover:underline"
                      >
                        {src.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <aside>
              <h2>
                {isRomanUrdu
                  ? `${article.serviceName} mein madad chahiye?`
                  : `Need help with ${article.serviceName}?`}
              </h2>
              <p>
                {isRomanUrdu
                  ? "Dekhein ke AYMO DIGITAL kis tarah aap ka setup, deliverables, aur reporting transparently handle karta hai."
                  : "See what AYMO can handle, what you receive, and how the process works."}
              </p>
              <div className="flex flex-wrap gap-3">
                <Button asChild variant="hero">
                  <Link to="/services/$service" params={{ service: article.serviceSlug }}>
                    {isRomanUrdu ? "Service dekhein" : "Explore the service"} <ArrowRight />
                  </Link>
                </Button>
                <Button asChild variant="outline">
                  <Link to="/contact">
                    {isRomanUrdu ? "Free Consultation Book Karein" : "Book a Consultation"}
                  </Link>
                </Button>
                <Button asChild variant="outline">
                  <Link to="/guides">Browse all guides</Link>
                </Button>
              </div>
            </aside>
          </div>
        </div>
      </article>

      <section className="border-t border-border bg-muted/40">
        <div className="page-shell py-16">
          <h2 className="font-display text-2xl font-extrabold">
            {isRomanUrdu ? "Mazeed relevant guides" : "Related guides"}
          </h2>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {related.map((item) => (
              <Link
                key={item.slug}
                to="/blog/$slug"
                params={{ slug: item.slug }}
                className="flex flex-col rounded-lg border border-border bg-card p-5 font-bold hover:border-primary/40 hover:text-primary transition-colors"
              >
                <span className="text-[11px] font-semibold uppercase tracking-wider text-primary">
                  {item.language === "ur-Latn" ? `${item.category} · Roman Urdu` : item.category}
                </span>
                <span className="mt-2">{item.title}</span>
                <ArrowRight className="mt-auto pt-4 size-4" />
              </Link>
            ))}
          </div>
        </div>
      </section>
      <SiteFooter />
    </main>
  );
}

