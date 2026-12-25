import { createFileRoute, Outlet, Link, useLocation, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/legacy-client";
import { LogOut, Loader2, Menu, X, ArrowLeft, ChevronDown, Search } from "lucide-react";
import { useAuth } from "@/lib/use-auth";
import {
  ADMIN_NAV_SECTIONS,
  findAdminNavMatch,
  isAdminNavItemActive,
} from "@/lib/admin-nav";
import { AdminSecurityProvider } from "@/components/admin/AdminSecurityProvider";
import { AdminCommandPalette } from "@/components/admin/AdminCommandPalette";

export const Route = createFileRoute("/_authenticated/admin")({
  component: AdminLayout,
});

function AdminLayout() {
  const { user, isAdmin, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  const activeMatch = useMemo(() => findAdminNavMatch(location.pathname), [location.pathname]);

  const filteredSections = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ADMIN_NAV_SECTIONS;
    return ADMIN_NAV_SECTIONS.map((section) => ({
      ...section,
      items: section.items.filter(
        (item) =>
          item.label.toLowerCase().includes(q) ||
          section.title.toLowerCase().includes(q),
      ),
    })).filter((section) => section.items.length > 0);
  }, [query]);

  function toggleSection(id: string) {
    setCollapsed((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  async function signOut() {
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  if (loading) {
    return (
      <div className="grid min-h-[80vh] place-items-center">
        <Loader2 className="h-6 w-6 animate-spin text-cocoa" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="grid min-h-[80vh] place-items-center px-5">
        <div className="max-w-md rounded-2xl border border-espresso/12 bg-white/70 p-8 text-center backdrop-blur-xl shadow-sm">
          <h1 className="font-display text-2xl font-bold text-espresso">Not authorized</h1>
          <p className="mt-2 text-sm text-foreground/65">
            Signed in as {user?.email}, but this account does not have admin access.
          </p>
          <div className="mt-6 flex justify-center gap-2">
            <Link
              to="/"
              className="rounded-lg border border-espresso/15 bg-white/60 px-4 py-2 text-sm font-semibold text-espresso hover:bg-white transition-colors whitespace-nowrap"
            >
              Home
            </Link>
            <button
              onClick={signOut}
              className="rounded-lg bg-espresso px-4 py-2 text-sm font-semibold text-white hover:bg-cocoa transition-colors whitespace-nowrap"
            >
              Sign out
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-espresso/10 bg-white/75 px-4 py-3 backdrop-blur-xl lg:hidden">
        <button
          onClick={() => setOpen(!open)}
          aria-label="Toggle admin menu"
          className="grid h-9 w-9 place-items-center rounded-lg border border-espresso/12 bg-white/70 text-espresso"
        >
          {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
        <span className="truncate px-3 font-display text-sm font-bold text-espresso whitespace-nowrap">
          {activeMatch ? activeMatch.item.label : "AYMO DIGITAL Admin"}
        </span>
        <button
          onClick={signOut}
          aria-label="Sign out"
          className="grid h-9 w-9 place-items-center rounded-lg border border-espresso/12 bg-white/70 text-espresso"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </header>

      {/* Mobile backdrop */}
      {open && (
        <div
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-30 bg-espresso/40 backdrop-blur-[2px] lg:hidden"
        />
      )}

      <div className="mx-auto flex w-full max-w-[1440px] gap-6 px-4 py-5 lg:px-6">
        {/* Organized Sidebar Navigation (60% solid / 40% glass) */}
        <aside
          className={`fixed inset-y-0 left-0 z-40 flex w-[272px] shrink-0 flex-col border-r border-espresso/10 bg-white/85 backdrop-blur-xl transition-transform duration-200 lg:sticky lg:top-5 lg:z-auto lg:h-[calc(100vh-2.5rem)] lg:w-[260px] lg:translate-x-0 lg:rounded-2xl lg:border lg:bg-white/65 ${
            open ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          {/* Sidebar Header */}
          <div className="shrink-0 border-b border-espresso/10 px-4 pt-4 pb-3.5">
            <div className="flex items-center justify-between gap-2">
              <Link
                to="/admin"
                className="font-display text-base font-bold tracking-tight text-espresso whitespace-nowrap truncate"
              >
                AYMO Admin
              </Link>
              <button
                onClick={() => setOpen(false)}
                aria-label="Close admin menu"
                className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-espresso/12 text-espresso lg:hidden"
              >
                <X className="h-4 w-4" />
              </button>
              <Link
                to="/"
                className="hidden items-center gap-1 text-xs font-medium text-foreground/60 hover:text-espresso transition-colors whitespace-nowrap shrink-0 lg:inline-flex"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Site
              </Link>
            </div>
            <p className="mt-1 truncate text-xs text-foreground/55">{user?.email}</p>

            {/* Quick module search */}
            <div className="relative mt-3">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-foreground/45" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Find module..."
                aria-label="Filter admin modules"
                className="h-8 w-full rounded-lg border border-espresso/12 bg-white/75 pl-8 pr-3 text-xs text-espresso placeholder:text-foreground/45 focus:border-cocoa/50 focus:outline-none"
              />
            </div>
          </div>

          {/* Scrollable Categorized Sections */}
          <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-4">
            {filteredSections.length === 0 ? (
              <p className="px-2 py-6 text-center text-xs text-foreground/55">
                No matching modules
              </p>
            ) : (
              filteredSections.map((section, idx) => {
                const isSearching = query.trim().length > 0;
                const isCollapsed = !isSearching && Boolean(collapsed[section.id]);
                return (
                  <div
                    key={section.id}
                    className={idx > 0 ? "border-t border-espresso/8 pt-3.5" : ""}
                  >
                    <button
                      type="button"
                      onClick={() => toggleSection(section.id)}
                      className="flex w-full items-center justify-between px-2 pb-1.5 text-left text-[11px] font-semibold tracking-wide text-foreground/55 hover:text-espresso transition-colors"
                    >
                      <span className="truncate">{section.title}</span>
                      <ChevronDown
                        className={`h-3.5 w-3.5 shrink-0 transition-transform duration-150 ${
                          isCollapsed ? "-rotate-90" : ""
                        }`}
                      />
                    </button>

                    {!isCollapsed && (
                      <div className="space-y-0.5">
                        {section.items.map((item) => {
                          const active = isAdminNavItemActive(item, location.pathname);
                          const Icon = item.icon;
                          return (
                            <Link
                              key={item.to}
                              // eslint-disable-next-line @typescript-eslint/no-explicit-any
                              to={item.to as any}
                              className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors whitespace-nowrap ${
                                active
                                  ? "bg-espresso text-white"
                                  : "text-foreground/75 hover:bg-espresso/6 hover:text-espresso"
                              }`}
                            >
                              <Icon
                                className={`h-4 w-4 shrink-0 ${
                                  active ? "text-white" : "text-foreground/55"
                                }`}
                              />
                              <span className="flex-1 truncate">{item.label}</span>
                              {item.meta && (
                                <span
                                  className={`shrink-0 text-[11px] font-medium ${
                                    active ? "text-white/75" : "text-cocoa"
                                  }`}
                                >
                                  {item.meta}
                                </span>
                              )}
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </nav>

          {/* Sidebar Footer */}
          <div className="shrink-0 border-t border-espresso/10 p-3">
            <Link
              to="/"
              className="mb-2 flex w-full items-center justify-center gap-2 rounded-lg border border-espresso/12 bg-white/60 px-3 py-2 text-xs font-semibold text-espresso hover:bg-white transition-colors lg:hidden"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> View site
            </Link>
            <button
              onClick={signOut}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-espresso/12 bg-white/65 px-3 py-2 text-xs font-semibold text-espresso hover:bg-espresso hover:text-white transition-colors whitespace-nowrap"
            >
              <LogOut className="h-3.5 w-3.5 shrink-0" />
              Sign out
            </button>
          </div>
        </aside>

        {/* Main Workspace Viewport */}
        <main className="min-w-0 flex-1 pb-16">
          {/* Desktop Breadcrumb Top Bar */}
          <div className="mb-5 hidden items-center justify-between gap-4 rounded-xl border border-espresso/10 bg-white/60 px-5 py-3 backdrop-blur-xl lg:flex">
            <div className="flex min-w-0 items-center gap-2 text-xs text-foreground/60">
              <Link
                to="/admin"
                className="font-medium text-foreground/65 hover:text-espresso transition-colors whitespace-nowrap shrink-0"
              >
                Admin
              </Link>
              {activeMatch && activeMatch.item.to !== "/admin" && (
                <>
                  <span aria-hidden="true">/</span>
                  <span className="truncate whitespace-nowrap">
                    {activeMatch.section.title}
                  </span>
                  <span aria-hidden="true">/</span>
                  <span className="truncate font-semibold text-espresso whitespace-nowrap">
                    {activeMatch.item.label}
                  </span>
                </>
              )}
              {(!activeMatch || activeMatch.item.to === "/admin") && (
                <>
                  <span aria-hidden="true">/</span>
                  <span className="font-semibold text-espresso whitespace-nowrap">
                    Overview
                  </span>
                </>
              )}
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <AdminCommandPalette />
              <Link
                to="/admin/security"
                className="text-xs font-semibold text-foreground/70 hover:text-espresso transition-colors whitespace-nowrap shrink-0"
              >
                Security & 2FA
              </Link>
              <Link
                to="/admin/analytics"
                className="text-xs font-semibold text-foreground/70 hover:text-espresso transition-colors whitespace-nowrap shrink-0"
              >
                Live Analytics
              </Link>
              <Link
                to="/"
                className="rounded-lg border border-espresso/15 bg-white/75 px-3 py-1.5 text-xs font-semibold text-espresso hover:bg-espresso hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                View Site
              </Link>
            </div>
          </div>

          <AdminSecurityProvider onSignOut={signOut}>
            <Outlet />
          </AdminSecurityProvider>
        </main>
      </div>
    </div>
  );
}