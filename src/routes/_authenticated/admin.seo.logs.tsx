import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { Loader2, RefreshCw, Shield } from "lucide-react";
import { supabase } from "@/integrations/supabase/legacy-client";

interface AuditLogRow {
  id: string;
  actor_email: string;
  action: string;
  entity_type: string;
  entity_id: string;
  details: Record<string, unknown>;
  created_at: string;
}

export const Route = createFileRoute("/_authenticated/admin/seo/logs")({
  component: AdminSeoLogsPage,
});

function AdminSeoLogsPage() {
  const [logs, setLogs] = useState<AuditLogRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data, error: err } = await (supabase.from as any)("audit_logs")
        .select("id,actor_email,action,entity_type,entity_id,details,created_at")
        .order("created_at", { ascending: false })
        .limit(100);
      if (err) {
        setError(
          /does not exist|schema cache/i.test(err.message)
            ? "The audit_logs table is not initialized yet. Run supabase/seo-enterprise-setup.sql in Supabase."
            : err.message,
        );
        setLogs([]);
      } else {
        setLogs((data as AuditLogRow[]) ?? []);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load audit logs.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-black text-espresso">SEO &amp; Brand Audit Logs</h1>
          <p className="text-xs text-muted-foreground">
            Read-only change history for sensitive brand, location, redirect, and SEO configuration updates.
          </p>
        </div>
        <button
          type="button"
          onClick={loadLogs}
          className="inline-flex items-center gap-1.5 rounded-xl border border-espresso/15 bg-white px-3.5 py-2 text-xs font-bold text-espresso hover:bg-sand/40 transition"
        >
          <RefreshCw className="size-3.5" /> Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-50/70 p-4 text-xs text-amber-900">
          {error}
        </div>
      )}

      <div className="overflow-x-auto rounded-2xl border border-espresso/10 bg-white">
        {loading ? (
          <div className="flex items-center justify-center p-12 text-muted-foreground">
            <Loader2 className="size-5 animate-spin" />
          </div>
        ) : logs.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 p-12 text-center text-xs text-muted-foreground">
            <Shield className="size-6 opacity-40" />
            <p className="font-semibold text-espresso">No audit log entries recorded yet</p>
            <p>Changes made after running the enterprise SEO SQL setup will appear here chronologically.</p>
          </div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="border-b border-espresso/10 bg-sand/40 text-[10px] font-bold uppercase tracking-wider text-espresso/70">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Actor</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Entity</th>
                <th className="px-4 py-3">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-espresso/6">
              {logs.map((row) => (
                <tr key={row.id} className="hover:bg-sand/20">
                  <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">
                    {new Date(row.created_at).toLocaleString()}
                  </td>
                  <td className="px-4 py-3 font-medium text-espresso">{row.actor_email || "System"}</td>
                  <td className="px-4 py-3 font-mono text-[11px] font-bold text-primary">{row.action}</td>
                  <td className="px-4 py-3 text-foreground/80">
                    {row.entity_type}
                    {row.entity_id ? ` (${row.entity_id})` : ""}
                  </td>
                  <td className="px-4 py-3 font-mono text-[10px] text-muted-foreground max-w-xs truncate">
                    {JSON.stringify(row.details ?? {})}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
