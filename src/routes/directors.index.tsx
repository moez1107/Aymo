import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHero, Reveal, SiteFooter, SiteHeader } from "@/components/site";
import { JsonLd } from "@/components/seo/JsonLd";
import { directors, slugifyName, type Director } from "@/lib/company-data";
import { buildAbsoluteUrl } from "@/lib/seo-inventory";
import { buildBreadcrumbSchema, buildPersonSchema, buildWebPageSchema } from "@/lib/schema-engine";
import { mergeByKey, useCmsList } from "@/lib/use-cms";

interface CmsDirectorRow extends Record<string, unknown> {
  slug?: string;
  name?: string;
  role_title?: string;
  bio?: string;
  long_bio?: string;
  photo_url?: string;
  location?: string;
  experience?: string;
  expertise?: string[];
  achievements?: string[];
  personal_message?: string;
  email?: string;
  phone?: string;
  linkedin_url?: string;
  twitter_url?: string;
  is_director?: boolean;
}

function mapCmsDirectors(rows: CmsDirectorRow[]): Director[] {
  const dirRows = rows.filter((r) => Boolean(r.name) && Boolean(r.is_director));
  if (dirRows.length === 0) return directors;
  const mapped: Partial<Director>[] = dirRows.map((r) => {
    const name = String(r.name);
    const slug = r.slug ? String(r.slug) : slugifyName(name);
    const initials = name
      .split(/\s+/)
      .map((p) => p[0] ?? "")
      .join("")
      .slice(0, 2)
      .toUpperCase();
    const shortText = String(r.bio || "").trim();
    const phoneDigits = r.phone ? String(r.phone).replace(/[^\d]/g, "") : "";
    return {
      slug,
      name,
      initials,
      role: String(r.role_title || "Director"),
      ...(r.photo_url ? { image: String(r.photo_url) } : {}),
      location: r.location ? String(r.location) : "Pakistan (PKT) · GMT Overlap",
      experience: r.experience ? String(r.experience) : "Leadership",
      ...(shortText ? { shortBio: shortText } : {}),
      overview: String(r.long_bio || shortText || ""),
      ...(Array.isArray(r.expertise) && r.expertise.length > 0
        ? { responsibilities: r.expertise.map(String) }
        : {}),
      ...(Array.isArray(r.achievements) && r.achievements.length > 0
        ? { achievements: r.achievements.map(String) }
        : {}),
      ...(r.personal_message ? { personalMessage: String(r.personal_message) } : {}),
      ...(phoneDigits
        ? {
            whatsapp: `https://wa.me/${phoneDigits}?text=${encodeURIComponent(`Hi ${name.split(" ")[0]}, I'd like to discuss a project.`)}`,
          }
        : {}),
      ...(r.email ? { email: String(r.email) } : {}),
      ...(r.linkedin_url ? { linkedin: String(r.linkedin_url) } : {}),
      ...(r.twitter_url ? { twitter: String(r.twitter_url) } : {}),
    };
  });
  return mergeByKey(directors, mapped, (d) => d.slug || (d.name ? slugifyName(d.name) : undefined));
}

export const Route = createFileRoute("/directors/")({
  head: () => {
    const title = "Leadership & Directors | AYMO";
    const description =
      "Meet the leadership team guiding strategy, engineering, and creative direction at AYMO.";
    const canonical = buildAbsoluteUrl("/directors");
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { property: "og:url", content: canonical },
        { property: "og:image", content: buildAbsoluteUrl(directors[0]?.image || "/aymo-logo.png") },
        { name: "twitter:card", content: "summary_large_image" },
      ],
      links: [{ rel: "canonical", href: canonical }],
    };
  },
  component: DirectorsPage,
});

function DirectorsPage() {
  const { items: displayDirectors } = useCmsList<CmsDirectorRow, Director>(
    "team_members",
    directors,
    mapCmsDirectors,
  );

  const schemas = [
    buildWebPageSchema({
      path: "/directors",
      title: "Leadership & Directors | AYMO",
      description:
        "Meet the leadership team guiding strategy, engineering, and creative direction at AYMO.",
      type: "CollectionPage",
    }),
    buildBreadcrumbSchema([
      { name: "Home", path: "/" },
      { name: "About", path: "/about" },
      { name: "Directors", path: "/directors" },
    ]),
    ...displayDirectors.map((d) =>
      buildPersonSchema({
        name: d.name,
        role: d.role,
        path: `/directors/${d.slug}`,
        image: d.image,
        description: d.shortBio,
      }),
    ),
  ];

  return (
    <main className="min-h-screen overflow-x-clip bg-transparent text-foreground">
      <JsonLd data={schemas} />
      <SiteHeader />

      <PageHero
        eyebrow="Leadership"
        title="Our"
        highlight="Directors."
        text="Select a director to view their full profile and background."
      />

      <section className="page-shell py-16 lg:py-24">
        <div className="mx-auto grid max-w-4xl gap-6 md:grid-cols-2">
          {displayDirectors.map((person, index) => (
            <Reveal key={person.slug} delay={index * 90}>
              <Link
                to="/directors/$slug"
                params={{ slug: person.slug }}
                className="group block h-full rounded-3xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label={`View profile for ${person.name}`}
              >
                <article className="ios-glass-card flex h-full flex-col items-center rounded-3xl p-7 text-center hover:-translate-y-1 hover:bg-white/75 sm:p-8">
                  <div className="relative size-32 shrink-0 overflow-hidden rounded-2xl bg-gradient-to-br from-violet-100/80 via-slate-100/70 to-sky-100/80 shadow-sm sm:size-36">
                    {person.image && (
                      <img
                        src={person.image}
                        alt={person.name}
                        referrerPolicy="no-referrer"
                        width={288}
                        height={288}
                        className="h-full w-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-105"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).style.display = "none";
                        }}
                      />
                    )}
                    <div className="absolute inset-0 -z-10 flex items-center justify-center font-display text-3xl font-bold text-primary/70">
                      {person.initials}
                    </div>
                  </div>

                  <div className="mt-6 flex flex-1 flex-col items-center">
                    <h2 className="font-display text-2xl font-bold tracking-tight text-foreground transition-colors group-hover:text-primary">
                      {person.name}
                    </h2>
                    <p className="mt-1 text-sm font-semibold text-primary">
                      {person.role}
                    </p>
                    <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                      {person.shortBio || person.overview}
                    </p>
                  </div>
                </article>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
