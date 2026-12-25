import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ArrowRight, Search, X } from "lucide-react";
import { ADMIN_NAV_SECTIONS } from "@/lib/admin-nav";

interface FlatItem {
  to: string;
  label: string;
  description: string;
  section: string;
}

export function AdminCommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const navigate = useNavigate();

  const items = useMemo<FlatItem[]>(() => {
    const list: FlatItem[] = [];
    for (const sec of ADMIN_NAV_SECTIONS) {
      for (const it of sec.items) {
        list.push({
          to: it.to,
          label: it.label,
          description: it.description,
          section: sec.title,
        });
      }
    }
    return list;
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 14);
    return items
      .filter(
        (it) =>
          it.label.toLowerCase().includes(q) ||
          it.description.toLowerCase().includes(q) ||
          it.section.toLowerCase().includes(q) ||
          it.to.toLowerCase().includes(q),
      )
      .slice(0, 14);
  }, [items, query]);

  const jump = (to: string) => {
    setOpen(false);
    setQuery("");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    navigate({ to: to as any });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="hidden items-center gap-2 rounded-lg border border-espresso/15 bg-white/75 px-3 py-1.5 text-xs font-medium text-foreground/65 transition hover:bg-white hover:text-espresso lg:inline-flex"
      >
        <Search className="size-3.5" />
        <span>Quick jump…</span>
        <kbd className="rounded border border-espresso/15 bg-cream/70 px-1.5 py-0.5 font-mono text-[10px] text-espresso/60">
          Ctrl+K
        </kbd>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-espresso/40 px-4 pt-20 backdrop-blur-sm"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-espresso/15 bg-white/95 shadow-2xl backdrop-blur-xl">
            <div className="flex items-center gap-2.5 border-b border-espresso/10 px-4 py-3">
              <Search className="size-4 shrink-0 text-espresso/50" />
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to module (e.g. pixels, integrations, backups, 2fa, invoices)..."
                className="flex-1 bg-transparent text-sm text-espresso outline-none placeholder:text-espresso/45"
              />
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close quick jump"
                className="grid size-7 place-items-center rounded-lg text-espresso/55 hover:bg-cream"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="max-h-[380px] overflow-y-auto p-2">
              {matches.length === 0 ? (
                <p className="py-8 text-center text-xs text-espresso/55">No matching modules found.</p>
              ) : (
                matches.map((item) => (
                  <button
                    key={item.to}
                    type="button"
                    onClick={() => jump(item.to)}
                    className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-espresso/5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-espresso">{item.label}</p>
                      <p className="truncate text-[11px] text-espresso/55">
                        {item.section} · {item.description}
                      </p>
                    </div>
                    <ArrowRight className="size-3.5 shrink-0 text-espresso/40" />
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
