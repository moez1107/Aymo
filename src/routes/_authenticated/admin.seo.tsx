import { createFileRoute, Link, Outlet, useLocation } from "@tanstack/react-router";

const SEO_TABS = [
  { to: "/admin/seo", label: "Command Center", exact: true },
  { to: "/admin/seo/brand", label: "Brand Settings" },
  { to: "/admin/seo/locations", label: "Locations" },
  { to: "/admin/seo/pages", label: "Page SEO" },
  { to: "/admin/seo/audit", label: "Technical Audit" },
  { to: "/admin/seo/keywords", label: "Keywords & Rank" },
  { to: "/admin/seo/competitors", label: "Competitors" },
  { to: "/admin/seo/backlinks", label: "Backlinks" },
  { to: "/admin/seo/media", label: "Media Audit" },
  { to: "/admin/seo/schema", label: "Schema" },
  { to: "/admin/seo/sitemaps", label: "Sitemaps & URLs" },
  { to: "/admin/seo/redirects", label: "Redirects" },
  { to: "/admin/seo/integrations", label: "Integrations" },
  { to: "/admin/seo/ai-visibility", label: "AEO & GEO" },
  { to: "/admin/seo/content", label: "Content Intelligence" },
  { to: "/admin/seo/recommendations", label: "Recommendations" },
  { to: "/admin/seo/logs", label: "Audit Logs" },
] as const;

export const Route = createFileRoute("/_authenticated/admin/seo")({
  head: () => ({
    meta: [{ name: "robots", content: "noindex, nofollow" }],
  }),
  component: AdminSeoLayout,
});

function AdminSeoLayout() {
  const location = useLocation();
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-1.5 overflow-x-auto rounded-2xl border border-espresso/10 bg-white/60 p-1.5 backdrop-blur-md">
        {SEO_TABS.map((tab) => {
          const active =
            "exact" in tab && tab.exact
              ? location.pathname === tab.to || location.pathname === `${tab.to}/`
              : location.pathname.startsWith(tab.to);
          return (
            <Link
              key={tab.to}
              to={tab.to}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                active
                  ? "bg-espresso text-white shadow-sm"
                  : "text-foreground/75 hover:bg-espresso/5 hover:text-espresso"
              }`}
            >
              {tab.label}
            </Link>
          );
        })}
      </div>
      <Outlet />
    </div>
  );
}
