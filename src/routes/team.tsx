import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { useState } from "react";
import { PageHero, Reveal, SiteFooter, SiteHeader } from "@/components/site";
import { JsonLd } from "@/components/seo/JsonLd";
import { team, type TeamMember } from "@/lib/company-data";
import { buildAbsoluteUrl } from "@/lib/seo-inventory";
import { buildBreadcrumbSchema, buildWebPageSchema } from "@/lib/schema-engine";
import { mergeByKey, useCmsList } from "@/lib/use-cms";

interface CmsTeamRow extends Record<string, unknown> {
  name?: string;
  role_title?: string;
  department?: string;
  bio?: string;
  photo_url?: string;
  experience?: string;
  expertise?: string[];
  is_director?: boolean;
}

const VALID_DEPARTMENTS = new Set<TeamMember["department"]>([
  "Engineering",
  "Growth",
  "Design",
  "Creative",
]);

function mapCmsTeam(rows: CmsTeamRow[]): TeamMember[] {
  const nonDirectors = rows.filter((r) => Boolean(r.name) && !r.is_director);
  if (nonDirectors.length === 0) return team;
  const mapped: Partial<TeamMember>[] = nonDirectors.map((r) => {
    const name = String(r.name);
    const initials = name
      .split(/\s+/)
      .map((p) => p[0] ?? "")
      .join("")
      .slice(0, 2)
      .toUpperCase();
    const rawDept = String(r.department || "") as TeamMember["department"];
    return {
      name,
      initials,
      role: String(r.role_title || "Specialist"),
      department: VALID_DEPARTMENTS.has(rawDept) ? rawDept : "Engineering",
      ...(r.photo_url ? { image: String(r.photo_url) } : {}),
      experience: r.experience ? String(r.experience) : "",
      expertise: Array.isArray(r.expertise) ? r.expertise.map(String) : [],
      bio: String(r.bio || ""),
    };
  });
  return mergeByKey(team, mapped, (m) => m.name);
}

export const Route = createFileRoute("/team")({
  head: () => {
    const title = "Our Team — Engineers, Marketers & Designers | AYMO";
    const description =
      "Meet the engineers, marketers, designers, and creative specialists at AYMO.";
    const canonical = buildAbsoluteUrl("/team");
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
  component: TeamPage,
});

const FILTER_OPTIONS = [
  { key: "all", label: "All" },
  { key: "engineering", label: "Engineering" },
  { key: "growth", label: "Growth" },
  { key: "design", label: "Design" },
  { key: "creative", label: "Creative" },
] as const;

function TeamPage() {
  const [selectedDept, setSelectedDept] = useState<string>("all");
  const { items: displayTeam } = useCmsList<CmsTeamRow, TeamMember>(
    "team_members",
    team,
    mapCmsTeam,
  );

  const filteredTeam =
    selectedDept === "all"
      ? displayTeam
      : displayTeam.filter((m) => m.department.toLowerCase() === selectedDept.toLowerCase());

  const schemas = [
    buildWebPageSchema({
      path: "/team",
      title: "Our Team — Engineers, Marketers & Designers | AYMO",
      description:
        "Meet the engineers, marketers, designers, and creative specialists at AYMO.",
      type: "CollectionPage",
    }),
    buildBreadcrumbSchema([
      { name: "Home", path: "/" },
      { name: "About", path: "/about" },
      { name: "Team", path: "/team" },
    ]),
  ];

  return (
    <main className="min-h-screen overflow-x-clip bg-transparent text-foreground">
      <JsonLd data={schemas} />
      <SiteHeader />

      <PageHero
        eyebrow="Our Team"
        title="The Specialists Behind"
        highlight="Every Project."
        text="Dedicated engineers, marketers, and designers working directly on your growth."
      />

      <section className="page-shell pt-12 pb-2">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {/* Interactive segmented filter bar */}
          <div
            role="tablist"
            aria-label="Filter team by department"
            className="ios-glass-clear inline-flex flex-wrap items-center gap-1 rounded-2xl p-1.5"
          >
            {FILTER_OPTIONS.map((opt) => {
              const active = selectedDept === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedDept(opt.key)}
                  className={`whitespace-nowrap rounded-xl px-4 py-2 text-sm font-semibold transition-all ${
                    active
                      ? "bg-white/80 text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <Link
            to="/directors"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary transition-colors hover:underline"
          >
            Meet the Directors <ArrowRight className="size-4" />
          </Link>
        </div>
      </section>

      <section className="page-shell py-12 pb-24">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredTeam.map((person, index) => (
            <Reveal key={person.name} delay={(index % 4) * 70}>
              <article className="ios-glass-card group flex h-full flex-col items-center rounded-3xl p-6 text-center hover:-translate-y-1 hover:bg-white/75">
                <div className="relative size-28 shrink-0 overflow-hidden rounded-2xl bg-gradient-to-br from-violet-100/80 via-slate-100/70 to-sky-100/80 shadow-sm sm:size-32">
                  {person.image && (
                    <img
                      src={person.image}
                      alt={person.name}
                      referrerPolicy="no-referrer"
                      width={256}
                      height={256}
                      className="h-full w-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-105"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).style.display = "none";
                      }}
                    />
                  )}
                  <div className="absolute inset-0 -z-10 flex items-center justify-center font-display text-2xl font-bold text-primary/70">
                    {person.initials}
                  </div>
                </div>

                <div className="mt-5 flex flex-1 flex-col items-center">
                  <h2 className="font-display text-lg font-bold tracking-tight text-foreground sm:text-xl">
                    {person.name}
                  </h2>
                  <p className="mt-1 text-xs font-semibold text-primary sm:text-sm">
                    {person.role}
                  </p>
                  <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                    {person.bio}
                  </p>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
