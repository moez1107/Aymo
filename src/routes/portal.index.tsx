import { createFileRoute, Link } from "@tanstack/react-router";
import { DEPARTMENTS } from "@/departments/registry";
import { useAuth } from "@/lib/use-auth";
import { useStaffMember } from "@/lib/use-staff";
import { buildMailHref, useBrandSettings } from "@/lib/seo-store";
import { useSiteSettings } from "@/lib/site-settings";
import { LogIn, ShieldCheck } from "lucide-react";

export const Route = createFileRoute("/portal/")({
  head: () => ({
    meta: [
      { title: "Department Portals \u2014 AYMO DIGITAL" },
      { name: "description", content: "Select your department to sign in to the AYMO DIGITAL team portal." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: PortalIndex,
});

/** Maps department slug to its auth route path */
const AUTH_ROUTES: Record<string, string> = {
  "web-development": "/dev-auth",
  "seo": "/seo-auth",
  "graphic-design": "/gd-auth",
  "social-media": "/smm-auth",
  "project-management": "/pm-auth",
};

/** Cycle through a set of brand-consistent accent colours */
const ACCENT_COLORS = [
  "#2F8FFF", // blue
  "#10B981", // emerald
  "#F59E0B", // amber
  "#8B5CF6", // violet
  "#EF4444", // red
];

function PortalIndex() {
  const { isAdmin } = useAuth();
  const { staff } = useStaffMember();
  const { brand } = useBrandSettings();
  const { settings } = useSiteSettings();
  const adminEmail = brand.business_email || settings.email;
  const isManager = Boolean(staff?.active && ["manager", "admin", "director"].includes(staff.role.toLowerCase()));
  const directAccess = isAdmin || isManager;

  return (
    <div className="grid min-h-screen place-items-center bg-muted/40 px-5 py-16">
      <div className="w-full max-w-2xl">
        <div className="mb-6 flex items-center justify-between gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground"
          >
            ← Back to site
          </Link>
          {isAdmin && (
            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary hover:bg-primary/20"
            >
              <ShieldCheck className="h-3.5 w-3.5" /> Admin Console
            </Link>
          )}
        </div>

        <div className="mb-8 text-center">
          <h1 className="font-display text-3xl font-black text-foreground sm:text-4xl">
            Department Portals
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {directAccess
              ? "Manager & Admin access active — open any department workspace directly."
              : "Select your department to access your team workspace."}
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {DEPARTMENTS.map((dept, idx) => {
            const targetPath = directAccess ? `/portal/${dept.slug}` : (AUTH_ROUTES[dept.slug] ?? "/staff");
            const color = ACCENT_COLORS[idx % ACCENT_COLORS.length];
            const Icon = dept.sections[0]?.icon;

            return (
              <Link
                key={dept.slug}
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                to={targetPath as any}
                className="group flex items-center gap-4 rounded-2xl border border-border bg-card p-5 transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
              >
                <div
                  className="grid h-12 w-12 shrink-0 place-items-center rounded-xl"
                  style={{ background: `${color}18` }}
                >
                  {Icon
                    ? <Icon className="h-5 w-5" style={{ color }} />
                    : <span className="text-xs font-black" style={{ color }}>{dept.short}</span>
                  }
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-display font-black text-foreground group-hover:text-primary">
                    {dept.name}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">{dept.tagline}</p>
                </div>
                <LogIn className="h-4 w-4 shrink-0 text-muted-foreground transition group-hover:text-primary" />
              </Link>
            );
          })}
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <Link
            to="/clients"
            className="flex items-center justify-center gap-2 rounded-2xl border border-border bg-card p-4 text-sm font-bold text-foreground transition hover:border-primary/40 hover:bg-primary/5"
          >
            <LogIn className="h-4 w-4" /> Client Portal
          </Link>
          <Link
            to="/staff"
            className="flex items-center justify-center gap-2 rounded-2xl border border-border bg-card p-4 text-sm font-bold text-foreground transition hover:border-primary/40 hover:bg-primary/5"
          >
            <LogIn className="h-4 w-4" /> Staff Portal
          </Link>
        </div>

        <p className="mt-8 text-center text-xs text-muted-foreground">
          Need access?{" "}
          {adminEmail ? (
            <a href={buildMailHref(adminEmail)} className="font-bold text-foreground hover:text-primary">
              Contact your administrator
            </a>
          ) : (
            <Link to="/contact" className="font-bold text-foreground hover:text-primary">
              Contact your administrator
            </Link>
          )}
        </p>
      </div>
    </div>
  );
}
