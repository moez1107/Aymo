import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AlertTriangle, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/legacy-client";

interface RedirectRule {
  id: string;
  source_path: string;
  destination_url: string;
  status_code: 301 | 302 | 410;
  reason: string;
  is_active: boolean;
}

export const Route = createFileRoute("/_authenticated/admin/seo/redirects")({
  component: AdminSeoRedirectsPage,
});

function AdminSeoRedirectsPage() {
  const [rules, setRules] = useState<RedirectRule[]>([]);
  const [source, setSource] = useState("");
  const [dest, setDest] = useState("");
  const [code, setCode] = useState<301 | 302 | 410>(301);
  const [reason, setReason] = useState("");

  useEffect(() => {
    void (async () => {
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const { data } = await (supabase.from as any)("redirects").select("*").order("created_at", { ascending: false });
        if (Array.isArray(data)) setRules(data as RedirectRule[]);
      } catch {
        // table may not be installed yet
      }
    })();
  }, []);

  const chains = rules.filter((r) =>
    rules.some((other) => other.source_path === r.destination_url && other.id !== r.id),
  );

  async function addRule(e: React.FormEvent) {
    e.preventDefault();
    const s = source.trim().startsWith("/") ? source.trim() : `/${source.trim()}`;
    const d = dest.trim();
    if (!s || (code !== 410 && !d)) {
      toast.error("Source path and destination URL are required for redirects.");
      return;
    }
    if (s === d) {
      toast.error("Redirect loop detected: source and destination cannot match.");
      return;
    }
    const next: RedirectRule = {
      id: `red-${Date.now()}`,
      source_path: s,
      destination_url: code === 410 ? "" : d,
      status_code: code,
      reason: reason.trim(),
      is_active: true,
    };
    setRules((prev) => [next, ...prev]);
    setSource("");
    setDest("");
    setReason("");
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error } = await (supabase.from as any)("redirects").upsert(
        { source_path: next.source_path, destination_url: next.destination_url, status_code: next.status_code, reason: next.reason, is_active: true },
        { onConflict: "source_path" },
      );
      if (error) toast.warning("Saved locally. Run supabase/seo-enterprise-setup.sql to persist redirects.");
      else toast.success("Redirect rule saved.");
    } catch {
      toast.warning("Saved locally for review.");
    }
  }

  return (
    <div className="space-y-6 pb-10">
      <div className="border-b border-espresso/10 pb-4">
        <h1 className="font-display text-2xl font-bold tracking-tight text-espresso">
          Redirect Manager (301 / 302 / 410)
        </h1>
        <p className="mt-1 text-xs text-foreground/65">
          Manage permanent 301 moves, temporary 302 redirects, and 410 gone responses with automatic loop and redirect-chain detection.
        </p>
      </div>

      {chains.length > 0 && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{chains.length} redirect chain(s) detected. Point source URLs directly to the final destination.</span>
        </div>
      )}

      <form onSubmit={addRule} className="grid gap-3 rounded-2xl border border-espresso/10 bg-white/70 p-4 md:grid-cols-[1fr_1fr_90px_1fr_auto] md:items-end">
        <div>
          <label className="text-[11px] font-semibold text-espresso/75">Source Path</label>
          <input value={source} onChange={(e) => setSource(e.target.value)} placeholder="/old-page" className="mt-1 w-full rounded-lg border border-espresso/15 bg-white px-3 py-1.5 text-xs" />
        </div>
        <div>
          <label className="text-[11px] font-semibold text-espresso/75">Destination URL</label>
          <input value={dest} onChange={(e) => setDest(e.target.value)} placeholder="/new-page" disabled={code === 410} className="mt-1 w-full rounded-lg border border-espresso/15 bg-white px-3 py-1.5 text-xs disabled:opacity-50" />
        </div>
        <div>
          <label className="text-[11px] font-semibold text-espresso/75">Status</label>
          <select value={code} onChange={(e) => setCode(Number(e.target.value) as 301 | 302 | 410)} className="mt-1 w-full rounded-lg border border-espresso/15 bg-white px-2 py-1.5 text-xs">
            <option value={301}>301</option>
            <option value={302}>302</option>
            <option value={410}>410</option>
          </select>
        </div>
        <div>
          <label className="text-[11px] font-semibold text-espresso/75">Reason</label>
          <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Slug updated" className="mt-1 w-full rounded-lg border border-espresso/15 bg-white px-3 py-1.5 text-xs" />
        </div>
        <button type="submit" className="inline-flex items-center justify-center gap-1 rounded-lg bg-espresso px-3.5 py-2 text-xs font-semibold text-white hover:bg-cocoa">
          <Plus className="h-3.5 w-3.5" /> Add
        </button>
      </form>

      {rules.length === 0 ? (
        <div className="rounded-2xl border border-espresso/10 bg-white/60 p-6 text-center text-xs text-foreground/60">
          No redirects configured yet.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-espresso/10 bg-white/70">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-espresso/10 bg-sand/40 text-[11px] uppercase tracking-wider text-espresso/70">
              <tr>
                <th className="px-4 py-2.5">Source</th>
                <th className="px-3 py-2.5">Destination</th>
                <th className="px-3 py-2.5">Code</th>
                <th className="px-3 py-2.5">Reason</th>
                <th className="px-3 py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-espresso/5">
              {rules.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-2.5 font-mono">{r.source_path}</td>
                  <td className="px-3 py-2.5 font-mono">{r.destination_url || "— (Gone)"}</td>
                  <td className="px-3 py-2.5 font-bold">{r.status_code}</td>
                  <td className="px-3 py-2.5 text-foreground/65">{r.reason}</td>
                  <td className="px-3 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={async () => {
                        setRules((prev) => prev.filter((item) => item.id !== r.id));
                        // eslint-disable-next-line @typescript-eslint/no-explicit-any
                        await (supabase.from as any)("redirects").delete().eq("id", r.id);
                      }}
                      className="text-red-600 hover:underline inline-flex items-center gap-1"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
