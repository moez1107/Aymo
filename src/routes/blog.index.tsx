import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Clock3 } from "lucide-react";
import { PageHero, Reveal, SiteFooter, SiteHeader } from "@/components/site";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  articles,
  getBlogCategories,
  slugifyCategory,
  type BlogArticle,
} from "@/lib/blog-data";
import { buildAbsoluteUrl } from "@/lib/seo-inventory";
import { buildBreadcrumbSchema, buildWebPageSchema } from "@/lib/schema-engine";
import { mergeByKey, useCmsList } from "@/lib/use-cms";

export const Route = createFileRoute("/blog/")({
  head: () => {
    const title = "Digital Marketing & Growth Blog | AYMO";
    const description =
      "Practical guides about digital strategy, technical SEO, paid ads, lead generation, and conversion from AYMO.";
    const canonical = buildAbsoluteUrl("/blog");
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
  component: BlogPage,
});

interface CmsBlogRow extends Record<string, unknown> {
  slug?: string;
  title?: string;
  excerpt?: string;
  content?: string;
  cover_url?: string;
  tags?: string[];
  published_at?: string;
  created_at?: string;
}

function mapCmsPosts(rows: CmsBlogRow[]): BlogArticle[] {
  const mapped: Partial<BlogArticle>[] = rows
    .filter((r) => Boolean(r.slug && r.title))
    .map((r) => {
      const dateRaw = r.published_at || r.created_at;
      const dateLabel = dateRaw
        ? new Date(dateRaw).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })
        : "Latest";
      const words = String(r.content || r.excerpt || "").trim().split(/\s+/).filter(Boolean).length;
      const mins = Math.max(1, Math.round(words / 200));
      return {
        slug: String(r.slug),
        title: String(r.title),
        category: Array.isArray(r.tags) && r.tags[0] ? String(r.tags[0]) : "Insights",
        summary: String(r.excerpt || ""),
        date: dateLabel,
        readTime: `${mins} min read`,
        image: r.cover_url ? String(r.cover_url) : "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=1200&q=80",
        imageAlt: String(r.title),
        serviceSlug: "seo",
        serviceName: "Search Engine Optimization (SEO)",
        intro: String(r.excerpt || r.content || ""),
        sections: r.content ? [{ heading: "Overview", paragraphs: String(r.content).split(/\n\s*\n/).filter(Boolean) }] : [],
      };
    });
  return mergeByKey(articles, mapped, (a) => a.slug);
}

function BlogPage() {
  const { items: displayArticles } = useCmsList<CmsBlogRow, BlogArticle>("blog_posts", articles, mapCmsPosts);
  const categories = getBlogCategories(displayArticles);

  const schemas = [
    buildWebPageSchema({
      path: "/blog",
      title: "Digital Marketing & Growth Blog | AYMO",
      description:
        "Practical guides about digital strategy, technical SEO, paid ads, lead generation, and conversion.",
      type: "CollectionPage",
    }),
    buildBreadcrumbSchema([
      { name: "Home", path: "/" },
      { name: "Blog", path: "/blog" },
    ]),
  ];

  return (
    <main className="overflow-x-clip bg-transparent text-foreground">
      <JsonLd data={schemas} />
      <SiteHeader />
      <PageHero
        eyebrow="AYMO Insights"
        title="Marketing guides for"
        highlight="better decisions."
        text="Clear educational articles about strategy, advertising, SEO, and customer growth."
      />

      <section className="page-shell pt-12">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md border border-primary bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground">
              All Topics ({displayArticles.length})
            </span>
            {categories.map((cat) => (
              <Link
                key={cat.slug}
                to="/blog/category/$slug"
                params={{ slug: cat.slug }}
                className="rounded-md border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground/80 hover:border-primary/40 hover:text-primary transition-colors"
              >
                {cat.name} ({cat.count})
              </Link>
            ))}
          </div>
          <Link to="/guides" className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline">
            View structured playbooks <ArrowRight className="size-3.5" />
          </Link>
        </div>
      </section>

      <section className="page-shell grid gap-6 py-12 md:grid-cols-2 lg:grid-cols-3">
        {displayArticles.map((article, index) => (
          <Reveal key={article.slug} delay={(index % 3) * 100}>
            <article className="blog-card">
              <Link to="/blog/$slug" params={{ slug: article.slug }}>
                <img src={article.image} alt={article.imageAlt} loading="lazy" width={1200} height={800} />
              </Link>
              <div>
                <Link
                  to="/blog/category/$slug"
                  params={{ slug: slugifyCategory(article.category) }}
                  className="inline-block hover:underline"
                >
                  <span>
                    {article.language === "ur-Latn"
                      ? `${article.category} · Roman Urdu`
                      : article.category}
                  </span>
                </Link>
                <h2>
                  <Link to="/blog/$slug" params={{ slug: article.slug }}>
                    {article.title}
                  </Link>
                </h2>
                <p>{article.summary}</p>
                <small>
                  <Clock3 /> {article.readTime} · {article.date}
                </small>
                <Link className="arrow-link" to="/blog/$slug" params={{ slug: article.slug }}>
                  Read article <ArrowRight />
                </Link>
              </div>
            </article>
          </Reveal>
        ))}
      </section>
      <SiteFooter />
    </main>
  );
}
