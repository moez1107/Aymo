import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/legacy-client";
import { ArrowRight } from "lucide-react";
import { DashboardOverview } from "@/components/admin/DashboardOverview";
import { ADMIN_DASHBOARD_SECTIONS } from "@/lib/admin-nav";

export const Route = createFileRoute("/_authenticated/admin/")({
  component: Dashboard,
});

function Dashboard() {
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [loadingCounts, setLoadingCounts] = useState(true);

  useEffect(() => {
    let active = true;
    const uniqueTables = Array.from(
      new Set(
        ADMIN_DASHBOARD_SECTIONS.flatMap((section) =>
          section.items
            .map((item) => item.table)
            .filter((t): t is string => Boolean(t)),
        ),
      ),
    );

    (async () => {
      const entries = await Promise.all(
        uniqueTables.map(async (table) => {
          try {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const { count } = await (supabase.from as any)(table).select("*", {
              count: "exact",
              head: true,
            });
            return [table, count ?? 0] as const;
          } catch {
            return [table, 0] as const;
          }
        }),
      );
      if (active) {
        setCounts(Object.fromEntries(entries));
        setLoadingCounts(false);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-8 pb-10">
      {/* Page Title & Quick Actions */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-espresso/10 pb-5">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-bold tracking-tight text-espresso sm:text-3xl">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-foreground/65">
            Track activity and open any admin module arranged by workflow.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Link
            to="/admin/bookings"
            className="rounded-lg border border-espresso/15 bg-white/70 px-3.5 py-2 text-xs font-semibold text-espresso hover:bg-white transition-colors whitespace-nowrap"
          >
            View Bookings
          </Link>
          <Link
            to="/admin/invoices"
            className="rounded-lg bg-espresso px-3.5 py-2 text-xs font-semibold text-white hover:bg-cocoa transition-colors whitespace-nowrap"
          >
            Manage Invoices
          </Link>
        </div>
      </div>

      {/* KPI Metrics & Charts */}
      <DashboardOverview />

      {/* Categorized Admin Modules — exact same order as Sidebar */}
      <div className="space-y-8 pt-2">
        {ADMIN_DASHBOARD_SECTIONS.map((section, sectionIndex) => (
          <section key={section.id} className="space-y-3.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-espresso/10 pb-2.5">
              <div className="min-w-0">
                <h2 className="font-display text-lg font-bold text-espresso">
                  0{sectionIndex + 1}. {section.title}
                </h2>
                <p className="text-xs text-foreground/60">{section.description}</p>
              </div>
              <span className="text-xs font-medium text-foreground/55 tabular-nums whitespace-nowrap">
                {section.items.length} modules
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {section.items.map((item) => {
                const Icon = item.icon;
                const count = item.table ? counts[item.table] : undefined;
                return (
                  <Link
                    key={item.to}
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    to={item.to as any}
                    className="group flex h-full flex-col justify-between rounded-xl border border-espresso/10 bg-white/65 p-4 backdrop-blur-md transition-colors hover:border-cocoa/35 hover:bg-white/80"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-espresso/8 text-espresso transition-colors group-hover:bg-espresso group-hover:text-white">
                        <Icon className="h-4 w-4" />
                      </div>
                      <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-foreground/35 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-espresso" />
                    </div>

                    <div className="mt-4 min-w-0">
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="truncate text-sm font-semibold text-espresso">
                          {item.label}
                        </h3>
                        {item.table ? (
                          <span className="shrink-0 font-mono text-sm font-semibold text-cocoa tabular-nums">
                            {loadingCounts ? "—" : (count ?? 0)}
                          </span>
                        ) : (
                          item.meta && (
                            <span className="shrink-0 text-xs font-medium text-cocoa">
                              {item.meta}
                            </span>
                          )
                        )}
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-foreground/60">
                        {item.description}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
