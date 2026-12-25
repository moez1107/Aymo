import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Clock3 } from "lucide-react";
import { PageHero, Reveal, SiteFooter, SiteHeader } from "@/components/site";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  articlesByCategorySlug,
  categoryBySlug,
  getBlogCategories,
} from "@/lib/blog-data";
import { buildAbsoluteUrl } from "@/lib/seo-inventory";
import { buildBreadcrumbSchema, buildWebPageSchema } from "@/lib/schema-engine";

export const Route = createFileRoute("/blog/category/$slug")({
  loader: ({ params }) => {
    const category = categoryBySlug(params.slug);
    if (!category) throw notFound();
    const items = articlesByCategorySlug(params.slug);
    return { category, items };
  },
  head: ({ loaderData, params }) => {
    const category = loaderData?.category;
    const title = category
      ? `${category.name} Guides & Articles | AYMO`
      : "Category Not Found | AYMO";
    const description =
      category?.description || "Browse practical marketing, SEO, and engineering guides by topic.";
    const canonical = buildAbsoluteUrl(`/blog/category/${category?.slug || params.slug}`);
    const ogImage = loaderData?.items?.[0]?.image || buildAbsoluteUrl("/aymo-logo.png");
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { property: "og:url", content: canonical },
        { property: "og:image", content: ogImage },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "robots", content: category ? "index, follow" : "noindex, follow" },
      ],
      links: [{ rel: "canonical", href: canonical }],
    };
  },
  component: BlogCategoryPage,
});

function BlogCategoryPage() {
  const { category, items } = Route.useLoaderData();
  const categories = getBlogCategories();

  const schemas = [
    buildWebPageSchema({
      path: `/blog/category/${category.slug}`,
      title: `${category.name} Guides & Articles | AYMO`,
      description: category.description,
      type: "CollectionPage",
    }),
    buildBreadcrumbSchema([
      { name: "Home", path: "/" },
      { name: "Blog", path: "/blog" },
      { name: category.name, path: `/blog/category/${category.slug}` },
    ]),
  ];

  return (
    <main className="overflow-x-clip bg-transparent text-foreground">
      <JsonLd data={schemas} />
      <SiteHeader />

      <PageHero
        eyebrow="Topic Archive"
        title={category.name}
        highlight="Insights."
        text={category.description}
      />

      <section className="page-shell pt-10">
        <nav aria-label="Breadcrumb" className="text-xs text-muted-foreground">
          <Link to="/" className="hover:text-primary">Home</Link>
          {" / "}
          <Link to="/blog" className="hover:text-primary">Blog</Link>
          {" / "}
          <span className="font-semibold text-foreground">{category.name}</span>
        </nav>

        <div className="mt-6 flex flex-wrap items-center gap-2 border-b border-border pb-6">
          <Link
            to="/blog"
            className="rounded-md border border-border bg-card px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:border-primary/40 hover:text-primary transition-colors"
          >
            All Topics
          </Link>
          {categories.map((cat) => {
            const active = cat.slug === category.slug;
            return (
              <Link
                key={cat.slug}
                to="/blog/category/$slug"
                params={{ slug: cat.slug }}
                className={`rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-foreground/80 hover:border-primary/40 hover:text-primary"
                }`}
              >
                {cat.name} ({cat.count})
              </Link>
            );
          })}
        </div>
      </section>

      <section className="page-shell grid gap-6 py-12 md:grid-cols-2 lg:grid-cols-3">
        {items.map((article, index) => (
          <Reveal key={article.slug} delay={(index % 3) * 100}>
            <article className="blog-card">
              <Link to="/blog/$slug" params={{ slug: article.slug }}>
                <img src={article.image} alt={article.imageAlt} loading="lazy" width={1200} height={800} />
              </Link>
              <div>
                <span>
                  {article.language === "ur-Latn"
                    ? `${article.category} · Roman Urdu`
                    : article.category}
                </span>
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

      <section className="page-shell pb-20">
        <Link
          to="/blog"
          className="inline-flex items-center gap-2 text-xs font-bold text-primary hover:underline"
        >
          <ArrowLeft className="size-3.5" /> Back to all articles
        </Link>
      </section>

      <SiteFooter />
    </main>
  );
}
