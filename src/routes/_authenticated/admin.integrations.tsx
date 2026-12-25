import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  MessageCircle,
  RefreshCw,
  Save,
  Send,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import { adminAuthedFetch, type DbIssueKind } from "@/lib/admin-auth-fetch";
import { confirmAction } from "@/components/ui/confirm-dialog";
import { useAdminSecurity } from "@/components/admin/AdminSecurityProvider";
import type { IntegrationFieldDef } from "@/lib/integrations-catalog";

export const Route = createFileRoute("/_authenticated/admin/integrations")({
  head: () => ({
    meta: [
      { title: "API Keys & Automations — AYMO DIGITAL Admin" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminIntegrationsPage,
});

interface IntegrationItemStatus extends IntegrationFieldDef {
  configured: boolean;
  source: "db" | "env" | "none";
  maskedHint: string;
  updatedAt: string | null;
}

interface AutomationLogRow {
  id: string;
  event_type: string;
  channel: "email" | "whatsapp";
  recipient: string;
  status: "sent" | "failed" | "skipped";
  subject: string | null;
  error_message: string | null;
  created_at: string;
}

function AdminIntegrationsPage() {
  const { requestStepUp } = useAdminSecurity();
  const [loading, setLoading] = useState(true);
  const [dbReady, setDbReady] = useState(true);
  const [dbIssue, setDbIssue] = useState<DbIssueKind>("none");
  const [dbError, setDbError] = useState<string | null>(null);
  const [items, setItems] = useState<IntegrationItemStatus[]>([]);
  const [logs, setLogs] = useState<AutomationLogRow[]>([]);

  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [openGuides, setOpenGuides] = useState<Record<string, boolean>>({});
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const [testEmail, setTestEmail] = useState("aymo.digital2801@gmail.com");
  const [testPhone, setTestPhone] = useState("");
  const [testingChannel, setTestingChannel] = useState<"email" | "whatsapp" | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const resp = await adminAuthedFetch("/api/integrations/config");
      const data = (await resp.json().catch(() => ({}))) as {
        ok: boolean;
        dbReady?: boolean;
        dbIssue?: DbIssueKind;
        dbError?: string | null;
        items?: IntegrationItemStatus[];
        logs?: AutomationLogRow[];
        error?: string;
      };
      if (!resp.ok || !data.ok) {
        const msg = data.error || "Could not load integration vault.";
        setDbReady(false);
        setDbIssue(resp.status === 503 ? "db_unconfigured" : "db_error");
        setDbError(msg);
        toast.error(msg);
        return;
      }
      setDbReady(Boolean(data.dbReady));
      setDbIssue(data.dbIssue ?? (data.dbReady ? "none" : "db_error"));
      setDbError(data.dbError ?? null);
      setItems(Array.isArray(data.items) ? data.items : []);
      setLogs(Array.isArray(data.logs) ? data.logs : []);
    } catch {
      toast.error("Network error loading integration settings.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const saveKey = async (item: IntegrationItemStatus) => {
    const val = (drafts[item.key] || "").trim();
    if (!val) {
      toast.error(`Enter a value for ${item.label}.`);
      return;
    }
    const stepUpToken = await requestStepUp({
      action: "integrations_vault",
      title: `Save ${item.label}`,
      description:
        "API keys are encrypted with AES-256-GCM before storage. Verify with Google Authenticator + Email OTP.",
    });
    if (!stepUpToken) return;

    setBusyKey(item.key);
    try {
      const resp = await adminAuthedFetch("/api/integrations/config", {
        method: "POST",
        headers: {
          "x-admin-stepup": stepUpToken,
          "content-type": "application/json",
        },
        body: JSON.stringify({ action: "save", key: item.key, value: val }),
      });
      const data = (await resp.json()) as { ok: boolean; error?: string };
      if (!resp.ok || !data.ok) {
        toast.error(data.error || "Failed to save key.");
        return;
      }
      setDrafts((prev) => ({ ...prev, [item.key]: "" }));
      toast.success(`${item.label} encrypted and saved live!`);
      await load();
    } finally {
      setBusyKey(null);
    }
  };

  const removeKey = async (item: IntegrationItemStatus) => {
    const ok = await confirmAction({
      title: `Remove ${item.label}?`,
      description:
        "This deletes the stored encrypted value from your database vault. Environment variable fallback (if set) will still apply.",
      confirmLabel: "Remove",
      destructive: true,
    });
    if (!ok) return;

    const stepUpToken = await requestStepUp({
      action: "integrations_vault",
      title: `Remove ${item.label}`,
      description: "Verify with Google Authenticator + Email OTP to remove this integration key.",
    });
    if (!stepUpToken) return;

    setBusyKey(item.key);
    try {
      const resp = await adminAuthedFetch("/api/integrations/config", {
        method: "POST",
        headers: {
          "x-admin-stepup": stepUpToken,
          "content-type": "application/json",
        },
        body: JSON.stringify({ action: "delete", key: item.key }),
      });
      const data = (await resp.json()) as { ok: boolean; error?: string };
      if (!resp.ok || !data.ok) {
        toast.error(data.error || "Could not remove key.");
        return;
      }
      toast.success(`${item.label} removed.`);
      await load();
    } finally {
      setBusyKey(null);
    }
  };

  const runTest = async (channel: "email" | "whatsapp") => {
    const to = (channel === "email" ? testEmail : testPhone).trim();
    if (!to) {
      toast.error(channel === "email" ? "Enter a test email address." : "Enter a WhatsApp number with country code.");
      return;
    }
    setTestingChannel(channel);
    try {
      const resp = await adminAuthedFetch("/api/integrations/config", {
        method: "POST",
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify(
          channel === "email"
            ? { action: "test_email", to }
            : { action: "test_whatsapp", to },
        ),
      });
      const data = (await resp.json()) as { ok: boolean; error?: string };
      if (!resp.ok || !data.ok) {
        toast.error(data.error || `${channel} test failed.`);
      } else {
        toast.success(`Test ${channel === "email" ? "email" : "WhatsApp message"} sent to ${to}!`);
      }
      await load();
    } finally {
      setTestingChannel(null);
    }
  };

  const emailItems = items.filter((i) => i.category === "email");
  const waItems = items.filter((i) => i.category === "whatsapp" || i.category === "automation");

  const renderCard = (item: IntegrationItemStatus) => {
    const guideOpen = Boolean(openGuides[item.key]);
    return (
      <div
        key={item.key}
        className="rounded-2xl border border-espresso/10 bg-white/75 p-4 shadow-sm backdrop-blur-xl"
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-semibold text-espresso">{item.label}</h3>
              {item.configured ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                  <CheckCircle2 className="size-3" />
                  Connected ({item.source === "db" ? "Vault" : "Env"})
                </span>
              ) : (
                <span className="rounded-full bg-espresso/10 px-2 py-0.5 text-[10px] font-semibold text-espresso/65">
                  Not set
                </span>
              )}
            </div>
            <p className="mt-1 text-xs leading-relaxed text-espresso/60">{item.description}</p>
            {item.maskedHint && (
              <p className="mt-1.5 font-mono text-[11px] text-espresso/70">
                Current: <strong>{item.maskedHint}</strong>
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => setOpenGuides((prev) => ({ ...prev, [item.key]: !prev[item.key] }))}
            className="inline-flex items-center gap-1 rounded-lg border border-espresso/15 bg-white px-2.5 py-1 text-[11px] font-semibold text-espresso hover:bg-cream"
          >
            Where to get it?
            {guideOpen ? <ChevronUp className="size-3" /> : <ChevronDown className="size-3" />}
          </button>
        </div>

        {guideOpen && (
          <div className="mt-3 rounded-xl border border-espresso/10 bg-cream/45 p-3 text-xs text-espresso/80">
            <ol className="list-decimal space-y-1 pl-4">
              {item.guideSteps.map((step, idx) => (
                <li key={idx}>{step}</li>
              ))}
            </ol>
            {item.guideUrl && (
              <a
                href={item.guideUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-flex items-center gap-1 font-semibold text-espresso underline underline-offset-2"
              >
                Open setup portal <ExternalLink className="size-3" />
              </a>
            )}
          </div>
        )}

        <div className="mt-3 flex flex-wrap gap-2">
          <input
            type={item.isSecret ? "password" : "text"}
            autoComplete="off"
            value={drafts[item.key] ?? ""}
            onChange={(e) => setDrafts((prev) => ({ ...prev, [item.key]: e.target.value }))}
            placeholder={item.configured ? "Paste new value to replace..." : item.placeholder}
            className="min-w-[220px] flex-1 rounded-xl border border-espresso/15 bg-white px-3.5 py-2 font-mono text-xs text-espresso outline-none focus:border-espresso/45"
          />
          <button
            type="button"
            onClick={() => void saveKey(item)}
            disabled={busyKey === item.key || !dbReady}
            className="inline-flex items-center gap-1.5 rounded-xl bg-espresso px-4 py-2 text-xs font-semibold text-white hover:bg-cocoa disabled:opacity-50"
          >
            {busyKey === item.key ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />}
            Save Encrypted
          </button>
          {item.source === "db" && (
            <button
              type="button"
              onClick={() => void removeKey(item)}
              disabled={busyKey === item.key}
              className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
            >
              <Trash2 className="size-3.5" />
              Remove
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-espresso/50">
            <KeyRound className="size-3.5" />
            <span>Encrypted Server Vault</span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight text-espresso sm:text-3xl">
            API Keys & Automations
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-espresso/65">
            Add your Resend Email key and Meta WhatsApp Cloud API credentials once. All keys are{" "}
            <strong className="font-semibold text-espresso">AES-256-GCM encrypted</strong> on the server and automatically power client welcome messages, project kickoff alerts, and Admin 2FA OTPs.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl border border-espresso/15 bg-white/80 px-4 py-2 text-xs font-semibold text-espresso shadow-sm backdrop-blur-md hover:bg-white disabled:opacity-50"
        >
          <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {!dbReady && (
        <div className="rounded-2xl border border-amber-400/40 bg-amber-50/85 p-4 text-xs text-amber-950 backdrop-blur-xl">
          <div className="flex items-start gap-2.5">
            <TriangleAlert className="mt-0.5 size-4 shrink-0 text-amber-600" />
            <div>
              {dbIssue === "migration_pending" ? (
                <>
                  <p className="font-semibold">Encrypted key storage table not visible yet</p>
                  <p className="mt-1 leading-relaxed">
                    Run <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono">supabase/aymo.sql</code>{" "}
                    once in your Supabase SQL Editor (includes automatic schema cache reload).
                    {dbError ? ` (${dbError})` : ""}
                  </p>
                </>
              ) : dbIssue === "db_unconfigured" ? (
                <>
                  <p className="font-semibold">Server Supabase environment variables missing</p>
                  <p className="mt-1 leading-relaxed">
                    Your SQL tables are NOT the problem. Add{" "}
                    <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono">SUPABASE_URL</code> and{" "}
                    <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono">SUPABASE_SECRET_KEY</code>{" "}
                    (or legacy <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono">SUPABASE_SERVICE_ROLE_KEY</code>){" "}
                    on your hosting server (Vercel/env).
                  </p>
                </>
              ) : (
                <>
                  <p className="font-semibold">Could not connect to encrypted key storage</p>
                  <p className="mt-1 leading-relaxed">{dbError || "Verify server Supabase keys and refresh."}</p>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Email Section */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Mail className="size-4 text-espresso/70" />
            <h2 className="text-base font-semibold text-espresso">Email Automation (Resend API)</h2>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="email"
              value={testEmail}
              onChange={(e) => setTestEmail(e.target.value)}
              placeholder="test@email.com"
              className="w-56 rounded-xl border border-espresso/15 bg-white/85 px-3 py-1.5 text-xs text-espresso outline-none"
            />
            <button
              type="button"
              onClick={() => void runTest("email")}
              disabled={testingChannel === "email"}
              className="inline-flex items-center gap-1.5 rounded-xl border border-espresso/20 bg-white px-3 py-1.5 text-xs font-semibold text-espresso hover:bg-cream disabled:opacity-50"
            >
              {testingChannel === "email" ? <Loader2 className="size-3 animate-spin" /> : <Send className="size-3" />}
              Send Test Email
            </button>
          </div>
        </div>
        <div className="grid gap-3">{emailItems.map(renderCard)}</div>
      </section>

      {/* WhatsApp Section */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <MessageCircle className="size-4 text-emerald-700" />
            <h2 className="text-base font-semibold text-espresso">Meta WhatsApp Cloud API</h2>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={testPhone}
              onChange={(e) => setTestPhone(e.target.value)}
              placeholder="923001234567"
              className="w-44 rounded-xl border border-espresso/15 bg-white/85 px-3 py-1.5 font-mono text-xs text-espresso outline-none"
            />
            <button
              type="button"
              onClick={() => void runTest("whatsapp")}
              disabled={testingChannel === "whatsapp"}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
            >
              {testingChannel === "whatsapp" ? <Loader2 className="size-3 animate-spin" /> : <Send className="size-3" />}
              Test WhatsApp
            </button>
          </div>
        </div>
        <div className="grid gap-3">{waItems.map(renderCard)}</div>
      </section>

      {/* Security note */}
      <div className="flex items-center gap-2.5 rounded-2xl border border-espresso/10 bg-white/60 px-4 py-3 text-xs text-espresso/70 backdrop-blur-md">
        <Lock className="size-4 shrink-0 text-espresso/60" />
        <span>
          Stored secrets are never sent back to the browser and cannot be read directly from the client database — only server-side routes decrypt them when sending notifications.
        </span>
      </div>

      {/* Automation Logs */}
      <section className="overflow-hidden rounded-2xl border border-espresso/10 bg-white/70 backdrop-blur-xl">
        <div className="flex items-center justify-between border-b border-espresso/10 px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-espresso">Recent Email & WhatsApp Logs</h2>
            <p className="text-xs text-espresso/60">
              Live history of automated client messages and integration tests.
            </p>
          </div>
          <span className="text-xs text-espresso/55">{logs.length} messages</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead className="border-b border-espresso/10 bg-espresso/[0.03] uppercase tracking-[0.08em] text-espresso/55">
              <tr>
                <th className="px-4 py-3 font-semibold">Channel</th>
                <th className="px-4 py-3 font-semibold">Event</th>
                <th className="px-4 py-3 font-semibold">Recipient</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-espresso/10">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-espresso/55">
                    No automated notifications sent yet. Send a test email or WhatsApp message above after saving your keys.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-white/60">
                    <td className="px-4 py-3 font-semibold capitalize text-espresso">{log.channel}</td>
                    <td className="px-4 py-3 font-mono text-[11px] text-espresso/75">{log.event_type}</td>
                    <td className="px-4 py-3 text-espresso/75">{log.recipient}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          log.status === "sent"
                            ? "bg-emerald-500/15 text-emerald-800"
                            : log.status === "failed"
                              ? "bg-red-500/15 text-red-700"
                              : "bg-espresso/10 text-espresso/70"
                        }`}
                      >
                        {log.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-espresso/65">{log.error_message || log.subject || "Delivered"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
