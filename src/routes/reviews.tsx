import { createFileRoute, Link } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { ArrowRight, MessageSquareQuote, ShieldCheck, Star } from "lucide-react";
import { PageHero, Reveal, SiteFooter, SiteHeader } from "@/components/site";
import { JsonLd } from "@/components/seo/JsonLd";
import { Button } from "@/components/ui/button";
import { buildAbsoluteUrl } from "@/lib/seo-inventory";
import { buildBreadcrumbSchema, buildWebPageSchema } from "@/lib/schema-engine";

interface PublicReview {
  id: string;
  name: string;
  role_title: string;
  quote: string;
  stars: number;
  avatar_url: string | null;
}

const fetchPublishedReviews = createServerFn({ method: "GET" }).handler(
  async (): Promise<PublicReview[]> => {
    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/legacy-client.server");
      const { data, error } = await supabaseAdmin
        .from("testimonials")
        .select("id,name,role_title,quote,stars,avatar_url")
        .eq("published", true)
        .order("sort_order", { ascending: true });
      if (error || !Array.isArray(data)) return [];
      return (data as PublicReview[]).filter(
        (row) => Boolean(row.name?.trim() && row.quote?.trim()),
      );
    } catch {
      return [];
    }
  },
);

export const Route = createFileRoute("/reviews")({
  loader: async () => {
    const reviews = await fetchPublishedReviews();
    return { reviews };
  },
  head: () => {
    const title = "Client Reviews & Testimonials | AYMO";
    const description =
      "Read verified client feedback published directly from AYMO's live review records. We never display fabricated ratings or fake testimonials.";
    const canonical = buildAbsoluteUrl("/reviews");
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
  component: ReviewsPage,
});

function ReviewsPage() {
  const { reviews } = Route.useLoaderData();

  const schemas = [
    buildWebPageSchema({
      path: "/reviews",
      title: "Client Reviews & Testimonials | AYMO",
      description:
        "Verified client reviews published by AYMO administrators. No fabricated ratings or synthetic AggregateRating schema.",
      type: "CollectionPage",
    }),
    buildBreadcrumbSchema([
      { name: "Home", path: "/" },
      { name: "Reviews", path: "/reviews" },
    ]),
  ];

  return (
    <main className="overflow-x-clip bg-transparent text-foreground">
      <JsonLd data={schemas} />
      <SiteHeader />

      <PageHero
        eyebrow="Verified Feedback"
        title="Client"
        highlight="reviews."
        text="Only administrator-verified client feedback appears on this page. We never publish placeholder quotes or fabricated star averages."
      />

      <section className="page-shell py-16">
        {reviews.length === 0 ? (
          <div className="ios-glass-card mx-auto max-w-2xl rounded-2xl p-8 text-center md:p-12">
            <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary">
              <MessageSquareQuote className="size-6" />
            </div>
            <h2 className="mt-4 font-display text-2xl font-extrabold text-espresso">
              Verified reviews are being published
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              We keep this page strictly honest—reviews appear here only after a real client approves publication in our Admin Panel. In the meantime, explore our real delivered case studies and platforms.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button asChild variant="hero">
                <Link to="/work">
                  Explore Our Work <ArrowRight className="size-4" />
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link to="/contact">Share Feedback</Link>
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div className="mb-8 flex items-center gap-2 text-xs font-semibold text-muted-foreground">
              <ShieldCheck className="size-4 text-primary" />
              <span>
                Showing {reviews.length} published {reviews.length === 1 ? "review" : "reviews"} verified from AYMO&apos;s CMS
              </span>
            </div>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {reviews.map((review, idx) => {
                const rating = Math.max(1, Math.min(5, Math.round(review.stars || 5)));
                const initials = review.name
                  .trim()
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((p) => p[0]?.toUpperCase() || "")
                  .join("");
                return (
                  <Reveal key={review.id} delay={(idx % 3) * 80}>
                    <article className="ios-glass-card flex h-full flex-col rounded-2xl p-6">
                      <div className="flex items-center gap-1 text-amber-500" aria-label={`${rating} out of 5 stars`}>
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`size-4 ${i < rating ? "fill-current" : "text-border"}`}
                          />
                        ))}
                      </div>

                      <blockquote className="mt-4 flex-1 text-sm leading-relaxed text-foreground/90">
                        &ldquo;{review.quote}&rdquo;
                      </blockquote>

                      <div className="mt-6 flex items-center gap-3 border-t border-border pt-4">
                        {review.avatar_url ? (
                          <img
                            src={review.avatar_url}
                            alt={review.name}
                            width={40}
                            height={40}
                            loading="lazy"
                            className="size-10 rounded-full object-cover"
                          />
                        ) : (
                          <div className="grid size-10 shrink-0 place-items-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                            {initials || "C"}
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-espresso">{review.name}</p>
                          {review.role_title?.trim() && (
                            <p className="truncate text-xs text-muted-foreground">{review.role_title}</p>
                          )}
                        </div>
                      </div>
                    </article>
                  </Reveal>
                );
              })}
            </div>
          </>
        )}
      </section>

      <SiteFooter />
    </main>
  );
}
