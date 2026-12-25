import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { Reveal } from "@/components/site/Reveal";
import { useLiveList } from "@/lib/use-live-list";
import { slugifyName } from "@/lib/company-data";

type Member = {
  id: string;
  name: string;
  slug: string | null;
  role_title: string | null;
  bio: string | null;
  photo_url: string | null;
  is_director?: boolean;
};

export function TeamStrip() {
  const { rows } = useLiveList<Member>("team_members", {
    orderBy: { column: "sort_order" },
    select: "id,name,slug,role_title,bio,photo_url,sort_order,published,is_director",
  });

  if (rows.length === 0) return null;

  return (
    <section className="bg-transparent py-20 lg:py-28">
      <div className="mx-auto max-w-[1280px] px-8">
        <Reveal>
          <div className="mb-12 flex flex-col items-center gap-2 text-center sm:flex-row sm:items-end sm:justify-between sm:text-left">
            <div>
              <h2 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                Our Team
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Senior specialists working directly on your project.
              </p>
            </div>
            <Link
              to="/team"
              className="hidden shrink-0 items-center gap-1.5 text-sm font-semibold text-primary transition hover:gap-2.5 sm:inline-flex"
            >
              Meet everyone <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
        </Reveal>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {rows.slice(0, 3).map((m, i) => {
            const card = (
              <article className="ios-glass-card group flex h-full flex-col items-center rounded-3xl p-6 text-center hover:-translate-y-1 hover:bg-white/75">
                <div className="relative size-28 shrink-0 overflow-hidden rounded-2xl bg-gradient-to-br from-violet-100/80 via-slate-100/70 to-sky-100/80 shadow-sm sm:size-32">
                  {m.photo_url ? (
                    <img
                      src={m.photo_url}
                      alt={m.name}
                      referrerPolicy="no-referrer"
                      width={256}
                      height={256}
                      className="h-full w-full object-cover object-top transition duration-500 group-hover:scale-105"
                      loading="lazy"
                    />
                  ) : (
                    <div className="grid h-full w-full place-items-center">
                      <span className="font-display text-3xl font-bold text-primary/70">
                        {m.name.slice(0, 1)}
                      </span>
                    </div>
                  )}
                </div>
                <div className="mt-5 flex flex-1 flex-col items-center">
                  <h3 className="font-display text-lg font-bold text-foreground transition-colors group-hover:text-primary sm:text-xl">
                    {m.name}
                  </h3>
                  {m.role_title && (
                    <p className="mt-1 text-xs font-semibold text-primary sm:text-sm">{m.role_title}</p>
                  )}
                  {m.bio && (
                    <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground line-clamp-3">
                      {m.bio}
                    </p>
                  )}
                </div>
              </article>
            );
            const directorSlug = m.slug || slugifyName(m.name);
            return (
              <Reveal key={m.id} delay={i * 70}>
                {m.is_director ? (
                  <Link to="/directors/$slug" params={{ slug: directorSlug }} className="block h-full">
                    {card}
                  </Link>
                ) : (
                  <Link to="/team" className="block h-full">
                    {card}
                  </Link>
                )}
              </Reveal>
            );
          })}
        </div>

        <Reveal delay={180}>
          <div className="mt-8 text-center sm:hidden">
            <Link to="/team" className="inline-flex items-center gap-2 text-sm font-semibold text-primary">
              Meet the team <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
