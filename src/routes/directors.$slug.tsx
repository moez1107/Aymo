import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Check, Linkedin, Mail, MessageCircle, Twitter } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Reveal, SiteFooter, SiteHeader } from "@/components/site";
import { JsonLd } from "@/components/seo/JsonLd";
import { directorBySlug, directors, slugifyName, type Director } from "@/lib/company-data";
import { buildAbsoluteUrl } from "@/lib/seo-inventory";
import { buildBreadcrumbSchema, buildPersonSchema, buildWebPageSchema } from "@/lib/schema-engine";
import { dbSelect } from "@/lib/rest";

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

function rowToDirector(r: CmsDirectorRow, fallback?: Director): Director {
  const name = String(r.name || fallback?.name || "Director");
  const slug = r.slug ? String(r.slug) : fallback?.slug || slugifyName(name);
  const initials = name
    .split(/\s+/)
    .map((p) => p[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const phoneDigits = r.phone ? String(r.phone).replace(/[^\d]/g, "") : "923173712950";
  const shortBio = r.bio ? String(r.bio) : fallback?.shortBio || "";
  const overview = r.long_bio ? String(r.long_bio) : fallback?.overview || shortBio;
  return {
    slug,
    name,
    initials,
    role: r.role_title ? String(r.role_title) : fallback?.role || "Director",
    image: r.photo_url ? String(r.photo_url) : fallback?.image || "",
    location: r.location ? String(r.location) : fallback?.location || "Pakistan (PKT) · GMT Overlap",
    experience: r.experience ? String(r.experience) : fallback?.experience || "",
    shortBio,
    overview,
    responsibilities:
      Array.isArray(r.expertise) && r.expertise.length > 0
        ? r.expertise.map(String)
        : fallback?.responsibilities || [],
    achievements:
      Array.isArray(r.achievements) && r.achievements.length > 0
        ? r.achievements.map(String)
        : fallback?.achievements || [],
    personalMessage: r.personal_message
      ? String(r.personal_message)
      : fallback?.personalMessage || "",
    whatsapp:
      fallback?.whatsapp ||
      `https://wa.me/${phoneDigits}?text=${encodeURIComponent(`Hi ${name.split(" ")[0]}, I'd like to discuss a project.`)}`,
    ...(r.email ? { email: String(r.email) } : fallback?.email ? { email: fallback.email } : {}),
    ...(r.linkedin_url
      ? { linkedin: String(r.linkedin_url) }
      : fallback?.linkedin
        ? { linkedin: fallback.linkedin }
        : {}),
    ...(r.twitter_url
      ? { twitter: String(r.twitter_url) }
      : fallback?.twitter
        ? { twitter: fallback.twitter }
        : {}),
  };
}

export const Route = createFileRoute("/directors/$slug")({
  loader: ({ params }) => {
    const match = directorBySlug(params.slug);
    return { slug: params.slug, staticDirector: match ?? null };
  },
  head: ({ loaderData, params }) => {
    const person = loaderData?.staticDirector;
    const title = person ? `${person.name} — ${person.role} | AYMO` : "Director Profile | AYMO";
    const description = person?.shortBio || "Leadership profile at AYMO.";
    const canonical = buildAbsoluteUrl(`/directors/${loaderData?.slug ?? params.slug}`);
    const ogImage = person?.image
      ? buildAbsoluteUrl(person.image)
      : buildAbsoluteUrl("/aymo-logo.png");
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "profile" },
        { property: "og:url", content: canonical },
        { property: "og:image", content: ogImage },
        { name: "twitter:card", content: "summary_large_image" },
      ],
      links: [{ rel: "canonical", href: canonical }],
    };
  },
  component: DirectorProfilePage,
});

function DirectorProfilePage() {
  const { slug, staticDirector } = Route.useLoaderData();
  const [person, setPerson] = useState<Director | null>(staticDirector);
  const [loading, setLoading] = useState(!staticDirector);
  const [otherDirectors, setOtherDirectors] = useState<Director[]>(() =>
    directors.filter((d) => d.slug !== slug),
  );

  useEffect(() => {
    let active = true;
    dbSelect<CmsDirectorRow>("team_members", {
      eq: { published: true },
      order: { column: "sort_order", ascending: true },
    }).then((rows) => {
      if (!active) return;
      if (rows.length > 0) {
        const dirRows = rows.filter((r) => Boolean(r.name) && Boolean(r.is_director));
        const liveRow = dirRows.find((r) => (r.slug ? String(r.slug) : slugifyName(String(r.name))) === slug);
        if (liveRow) {
          setPerson(rowToDirector(liveRow, staticDirector ?? undefined));
        }
        const mergedOthers = dirRows
          .map((r) => {
            const s = r.slug ? String(r.slug) : slugifyName(String(r.name));
            return rowToDirector(r, directorBySlug(s));
          })
          .filter((d) => d.slug !== slug);
        if (mergedOthers.length > 0) setOtherDirectors(mergedOthers);
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [slug, staticDirector]);

  if (loading && !person) {
    return (
      <main className="min-h-screen bg-transparent text-foreground">
        <SiteHeader />
        <div className="page-shell py-28 text-center">
          <p className="text-sm text-muted-foreground">Loading profile...</p>
        </div>
        <SiteFooter />
      </main>
    );
  }

  if (!person) {
    return (
      <main className="min-h-screen bg-transparent text-foreground">
        <SiteHeader />
        <section className="page-shell py-24">
          <div className="ios-glass-panel mx-auto max-w-xl rounded-3xl p-10 text-center">
            <h1 className="font-display text-3xl font-bold text-foreground">Director not found</h1>
            <p className="mt-3 text-sm text-muted-foreground">
              This profile may have been updated or moved.
            </p>
            <Button asChild variant="hero" className="mt-6">
              <Link to="/directors">
                <ArrowLeft className="size-4" /> Back to Directors
              </Link>
            </Button>
          </div>
        </section>
        <SiteFooter />
      </main>
    );
  }

  const firstName = person.name.split(" ")[0];

  const schemas = [
    buildWebPageSchema({
      path: `/directors/${person.slug}`,
      title: `${person.name} — ${person.role} | AYMO`,
      description: person.shortBio,
    }),
    buildPersonSchema({
      name: person.name,
      role: person.role,
      path: `/directors/${person.slug}`,
      image: person.image,
      description: person.shortBio,
    }),
    buildBreadcrumbSchema([
      { name: "Home", path: "/" },
      { name: "Directors", path: "/directors" },
      { name: person.name, path: `/directors/${person.slug}` },
    ]),
  ];

  return (
    <main className="min-h-screen overflow-x-clip bg-transparent text-foreground">
      <JsonLd data={schemas} />
      <SiteHeader />

      {/* Breadcrumb */}
      <div className="page-shell pt-10 pb-6">
        <Link
          to="/directors"
          className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground transition-colors hover:text-primary"
        >
          <ArrowLeft className="size-4" /> All Directors
        </Link>
      </div>

      {/* Hero Split Inside Liquid Glass Panel */}
      <section className="page-shell pb-16">
        <Reveal>
          <div className="ios-glass-panel overflow-hidden rounded-[2rem] p-6 sm:p-8 lg:p-10">
            <div className="grid gap-8 lg:grid-cols-12 lg:items-stretch lg:gap-12">
              {/* Portrait */}
              <div className="flex items-center justify-center lg:col-span-4">
                <div className="relative aspect-[3/4] w-full max-w-[240px] overflow-hidden rounded-2xl bg-gradient-to-br from-violet-100/80 via-slate-100/70 to-sky-100/80 shadow-md sm:max-w-[280px]">
                  {person.image && (
                    <img
                      src={person.image}
                      alt={person.name}
                      referrerPolicy="no-referrer"
                      width={560}
                      height={746}
                      className="h-full w-full object-cover object-top"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).style.display = "none";
                      }}
                    />
                  )}
                  <div className="absolute inset-0 -z-10 flex items-center justify-center font-display text-5xl font-bold text-primary/70">
                    {person.initials}
                  </div>
                </div>
              </div>

              {/* Bio & Actions */}
              <div className="flex flex-col justify-center lg:col-span-8">
                <p className="text-sm font-semibold text-primary">{person.role}</p>
                <h1 className="mt-2 font-display text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
                  {person.name}
                </h1>

                {(person.location || person.experience) && (
                  <p className="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-muted-foreground">
                    {person.location && <span>{person.location}</span>}
                    {person.location && person.experience && <span aria-hidden="true">·</span>}
                    {person.experience && <span>{person.experience}</span>}
                  </p>
                )}

                <p className="mt-6 max-w-2xl text-base leading-8 text-foreground/85">
                  {person.overview || person.shortBio}
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <Button asChild variant="hero" size="lg" className="rounded-full px-6">
                    <a href={person.whatsapp} target="_blank" rel="noopener noreferrer">
                      <MessageCircle className="size-4" />
                      Message {firstName} on WhatsApp
                    </a>
                  </Button>
                  {person.email && (
                    <Button asChild variant="outline" size="lg" className="ios-glass-clear rounded-full px-6">
                      <a href={`mailto:${person.email}`}>
                        <Mail className="size-4" />
                        Email {firstName}
                      </a>
                    </Button>
                  )}
                </div>

                {(person.linkedin || person.twitter) && (
                  <div className="mt-6 flex items-center gap-5 text-sm font-semibold text-muted-foreground">
                    {person.linkedin && (
                      <a
                        href={person.linkedin}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 transition-colors hover:text-primary"
                      >
                        <Linkedin className="size-4" /> LinkedIn
                      </a>
                    )}
                    {person.twitter && (
                      <a
                        href={person.twitter}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 transition-colors hover:text-primary"
                      >
                        <Twitter className="size-4" /> X / Twitter
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* Responsibilities & Achievements */}
      {(person.responsibilities.length > 0 || person.achievements.length > 0) && (
        <section className="page-shell pb-16">
          <div className="grid gap-6 md:grid-cols-2">
            {person.responsibilities.length > 0 && (
              <Reveal>
                <div className="ios-glass-card h-full rounded-3xl p-7 sm:p-8">
                  <h2 className="font-display text-xl font-bold text-foreground">
                    Core Focus &amp; Expertise
                  </h2>
                  <ul className="mt-5 space-y-3">
                    {person.responsibilities.map((item) => (
                      <li key={item} className="flex items-start gap-3 text-sm leading-6 text-foreground/80">
                        <Check className="mt-1 size-4 shrink-0 text-primary" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </Reveal>
            )}

            {person.achievements.length > 0 && (
              <Reveal delay={90}>
                <div className="ios-glass-card h-full rounded-3xl p-7 sm:p-8">
                  <h2 className="font-display text-xl font-bold text-foreground">
                    Selected Highlights
                  </h2>
                  <ul className="mt-5 space-y-3">
                    {person.achievements.map((item) => (
                      <li key={item} className="flex items-start gap-3 text-sm leading-6 text-foreground/80">
                        <Check className="mt-1 size-4 shrink-0 text-primary" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </Reveal>
            )}
          </div>
        </section>
      )}

      {/* Personal Note (clean glass surface, no thick left accent border) */}
      {person.personalMessage && (
        <section className="page-shell pb-16">
          <Reveal>
            <div className="ios-glass-panel rounded-3xl p-8 sm:p-10">
              <p className="text-sm font-semibold text-primary">A Note from {firstName}</p>
              <p className="mt-4 max-w-3xl font-display text-xl font-medium leading-relaxed text-foreground sm:text-2xl">
                &ldquo;{person.personalMessage}&rdquo;
              </p>
            </div>
          </Reveal>
        </section>
      )}

      {/* Other Directors */}
      {otherDirectors.length > 0 && (
        <section className="page-shell pb-20">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-6">
            <h2 className="font-display text-2xl font-bold text-foreground">Other Leadership</h2>
            <Link
              to="/team"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary transition-colors hover:underline"
            >
              View Specialist Team <ArrowRight className="size-4" />
            </Link>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {otherDirectors.map((other) => (
              <Link
                key={other.slug}
                to="/directors/$slug"
                params={{ slug: other.slug }}
                className="group block rounded-3xl"
              >
                <article className="ios-glass-card flex h-full items-center gap-5 rounded-3xl p-5 hover:-translate-y-1 hover:bg-white/75">
                  <div className="relative size-20 shrink-0 overflow-hidden rounded-2xl bg-gradient-to-br from-violet-100/80 via-slate-100/70 to-sky-100/80 shadow-sm sm:size-24">
                    {other.image && (
                      <img
                        src={other.image}
                        alt={other.name}
                        referrerPolicy="no-referrer"
                        width={192}
                        height={192}
                        className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).style.display = "none";
                        }}
                      />
                    )}
                    <div className="absolute inset-0 -z-10 flex items-center justify-center font-display text-2xl font-bold text-primary/70">
                      {other.initials}
                    </div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-display text-lg font-bold text-foreground group-hover:text-primary sm:text-xl">
                      {other.name}
                    </h3>
                    <p className="mt-0.5 text-xs font-semibold text-primary sm:text-sm">{other.role}</p>
                    <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                      {other.shortBio || other.overview}
                    </p>
                  </div>
                </article>
              </Link>
            ))}
          </div>
        </section>
      )}

      <SiteFooter />
    </main>
  );
}
