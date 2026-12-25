import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  CheckCircle2,
  CloudOff,
  Clock,
  Download,
  ExternalLink,
  FolderOpen,
  HardDrive,
  Loader2,
  Lock,
  RefreshCw,
  Save,
  ShieldCheck,
  TriangleAlert,
  Unlink,
  XCircle,
} from "lucide-react";
import { adminAuthedFetch, type DbIssueKind } from "@/lib/admin-auth-fetch";
import { confirmAction } from "@/components/ui/confirm-dialog";
import { useAdminSecurity } from "@/components/admin/AdminSecurityProvider";
import {
  BACKUP_TABLE_CATALOG,
  BACKUP_TABLE_GROUPS,
  DEFAULT_BACKUP_TABLES,
  type BackupTableGroup,
} from "@/lib/backup-tables";

export const Route = createFileRoute("/_authenticated/admin/backups")({
  head: () => ({
    meta: [
      { title: "Backups & Safety — AYMO DIGITAL Admin" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminBackupsPage,
});

interface BackupSettingsSafe {
  id: string;
  target_email: string;
  drive_folder_name: string;
  drive_folder_id: string | null;
  selected_tables: string[];
  schedule_hour_pkt: number;
  retention_days: number;
  encrypt_archives: boolean;
  enabled: boolean;
  google_connected: boolean;
  last_run_at: string | null;
  last_status: string | null;
  last_error: string | null;
  updated_at: string | null;
}

interface BackupEnvStatus {
  supabaseReady: boolean;
  googleOAuthReady: boolean;
  encryptionKeyReady: boolean;
  cronSecretReady: boolean;
  emailAlertsReady: boolean;
  missingEnv: string[];
}

interface BackupLogRow {
  id: string;
  triggered_by: string;
  status: string;
  target_email: string | null;
  tables_included: string[] | null;
  total_rows: number | null;
  file_name: string | null;
  file_size_bytes: number | null;
  drive_file_id: string | null;
  drive_folder_url: string | null;
  error_message: string | null;
  duration_ms: number | null;
  created_at: string;
}

const RETENTION_OPTIONS = [7, 14, 30, 60, 90, 180, 365];

function formatBytes(bytes: number | null | undefined): string {
  if (!bytes || bytes <= 0) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDateTime(value: string | null | undefined): string {
  if (!value) return "Never";
  try {
    return new Intl.DateTimeFormat("en-PK", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Karachi",
    }).format(new Date(value));
  } catch {
    return value;
  }
}

function extractFilenameFromHeader(header: string | null): string {
  if (!header) return `aymo-backup-${new Date().toISOString().slice(0, 10)}.json.gz`;
  const match = /filename="([^"]+)"/.exec(header);
  return match?.[1] || `aymo-backup-${new Date().toISOString().slice(0, 10)}.json.gz`;
}

function AdminBackupsPage() {
  const { requestStepUp } = useAdminSecurity();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [runningDrive, setRunningDrive] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const [dbReady, setDbReady] = useState(true);
  const [dbIssue, setDbIssue] = useState<DbIssueKind>("none");
  const [dbError, setDbError] = useState<string | null>(null);
  const [envStatus, setEnvStatus] = useState<BackupEnvStatus | null>(null);
  const [logs, setLogs] = useState<BackupLogRow[]>([]);
  const [googleConnected, setGoogleConnected] = useState(false);
  const [lastRunAt, setLastRunAt] = useState<string | null>(null);
  const [lastStatus, setLastStatus] = useState<string | null>(null);
  const [lastError, setLastError] = useState<string | null>(null);

  const [targetEmail, setTargetEmail] = useState("");
  const [driveFolderName, setDriveFolderName] = useState("AYMO Backups");
  const [retentionDays, setRetentionDays] = useState(30);
  const [encryptArchives, setEncryptArchives] = useState(true);
  const [enabled, setEnabled] = useState(false);
  const [selectedTables, setSelectedTables] = useState<string[]>([...DEFAULT_BACKUP_TABLES]);

  const applySettings = useCallback((s: BackupSettingsSafe) => {
    setTargetEmail(s.target_email || "");
    setDriveFolderName(s.drive_folder_name || "AYMO Backups");
    setRetentionDays(s.retention_days || 30);
    setEncryptArchives(Boolean(s.encrypt_archives));
    setEnabled(Boolean(s.enabled));
    setSelectedTables(
      Array.isArray(s.selected_tables) && s.selected_tables.length > 0
        ? s.selected_tables
        : [...DEFAULT_BACKUP_TABLES],
    );
    setGoogleConnected(Boolean(s.google_connected));
    setLastRunAt(s.last_run_at);
    setLastStatus(s.last_status);
    setLastError(s.last_error);
  }, []);

  const loadConfig = useCallback(async () => {
    setLoading(true);
    try {
      const resp = await adminAuthedFetch("/api/backups/config");
      const data = (await resp.json().catch(() => ({}))) as {
        ok: boolean;
        dbReady?: boolean;
        dbIssue?: DbIssueKind;
        dbError?: string;
        env?: BackupEnvStatus;
        settings?: BackupSettingsSafe;
        logs?: BackupLogRow[];
        error?: string;
      };
      if (!resp.ok || !data.ok) {
        const errText = data.error || "Could not load backup settings.";
        setDbReady(false);
        setDbIssue(resp.status === 503 ? "db_unconfigured" : "db_error");
        setDbError(errText);
        toast.error(errText);
        return;
      }
      setDbReady(Boolean(data.dbReady));
      setDbIssue(data.dbIssue ?? (data.dbReady ? "none" : "db_error"));
      setDbError(data.dbError || null);
      if (data.env) setEnvStatus(data.env);
      if (data.settings) applySettings(data.settings);
      setLogs(Array.isArray(data.logs) ? data.logs : []);
    } catch {
      toast.error("Network error while loading backup settings.");
    } finally {
      setLoading(false);
    }
  }, [applySettings]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const connected = params.get("connected");
      const err = params.get("error");
      if (connected === "1") {
        toast.success("Google Drive connected! Nightly 12:00 AM PKT backups are enabled.");
        window.history.replaceState({}, "", "/admin/backups");
      } else if (err) {
        toast.error(`Google Drive connection failed: ${decodeURIComponent(err)}`);
        window.history.replaceState({}, "", "/admin/backups");
      }
    }
    void loadConfig();
  }, [loadConfig]);

  const groupedCatalog = useMemo(() => {
    return BACKUP_TABLE_GROUPS.map((group: BackupTableGroup) => ({
      group,
      items: BACKUP_TABLE_CATALOG.filter((item) => item.group === group),
    }));
  }, []);

  const toggleTable = (table: string) => {
    setSelectedTables((prev) =>
      prev.includes(table) ? prev.filter((t) => t !== table) : [...prev, table],
    );
  };

  const toggleGroup = (tables: string[]) => {
    const allSelected = tables.every((t) => selectedTables.includes(t));
    if (allSelected) {
      setSelectedTables((prev) => prev.filter((t) => !tables.includes(t)));
    } else {
      setSelectedTables((prev) => [...new Set([...prev, ...tables])]);
    }
  };

  const saveSettings = async () => {
    if (selectedTables.length === 0) {
      toast.error("Select at least one table to back up.");
      return;
    }
    const stepUpToken = await requestStepUp({
      action: "backup_config",
      title: "Verify Backup Settings Change",
      description:
        "Changing backup destination, table selection, or encryption requires Dual-2FA (Google Authenticator + Email OTP).",
    });
    if (!stepUpToken) return;

    setSaving(true);
    try {
      const resp = await adminAuthedFetch("/api/backups/config", {
        method: "POST",
        headers: {
          "x-admin-stepup": stepUpToken,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          action: "save",
          target_email: targetEmail.trim(),
          drive_folder_name: driveFolderName.trim() || "AYMO Backups",
          selected_tables: selectedTables,
          retention_days: retentionDays,
          encrypt_archives: encryptArchives,
          enabled,
        }),
      });
      const data = (await resp.json()) as {
        ok: boolean;
        settings?: BackupSettingsSafe;
        error?: string;
      };
      if (!resp.ok || !data.ok) {
        toast.error(data.error || "Could not save backup settings.");
        return;
      }
      if (data.settings) applySettings(data.settings);
      toast.success("Backup settings saved.");
    } catch {
      toast.error("Failed to save backup settings.");
    } finally {
      setSaving(false);
    }
  };

  const connectGoogleDrive = async () => {
    const email = targetEmail.trim();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast.error("Enter a valid Gmail address before connecting Google Drive.");
      return;
    }
    setConnecting(true);
    try {
      // Save the chosen email, folder, and tables first so they persist across the OAuth redirect.
      if (dbReady && selectedTables.length > 0) {
        const stepUpToken = await requestStepUp({
          action: "backup_config",
          title: "Verify Google Drive Connection",
          description:
            "Linking a Google Drive backup destination requires Dual-2FA verification.",
        });
        if (!stepUpToken) return;
        await adminAuthedFetch("/api/backups/config", {
          method: "POST",
          headers: {
            "x-admin-stepup": stepUpToken,
            "content-type": "application/json",
          },
          body: JSON.stringify({
            action: "save",
            target_email: email,
            drive_folder_name: driveFolderName.trim() || "AYMO Backups",
            selected_tables: selectedTables,
            retention_days: retentionDays,
            encrypt_archives: encryptArchives,
            enabled,
          }),
        });
      }

      const resp = await adminAuthedFetch(
        `/api/backups/oauth?action=start&email=${encodeURIComponent(email)}`,
      );
      const data = (await resp.json()) as { ok: boolean; url?: string; error?: string };
      if (!resp.ok || !data.ok || !data.url) {
        toast.error(data.error || "Could not start Google Drive authorization.");
        return;
      }
      window.location.assign(data.url);
    } catch {
      toast.error("Could not reach the Google Drive authorization route.");
    } finally {
      setConnecting(false);
    }
  };

  const disconnectGoogleDrive = async () => {
    const ok = await confirmAction({
      title: "Disconnect Google Drive?",
      description:
        "This removes the encrypted refresh token and pauses automatic 12:00 AM backups. Existing backup files inside your Google Drive will stay untouched.",
      confirmLabel: "Disconnect",
      destructive: true,
    });
    if (!ok) return;

    const stepUpToken = await requestStepUp({
      action: "backup_config",
      title: "Verify Google Drive Disconnect",
      description:
        "Disconnecting automatic nightly backups is a critical action. Enter both Google Authenticator + Email OTP.",
    });
    if (!stepUpToken) return;

    setSaving(true);
    try {
      const resp = await adminAuthedFetch("/api/backups/config", {
        method: "POST",
        headers: {
          "x-admin-stepup": stepUpToken,
          "content-type": "application/json",
        },
        body: JSON.stringify({ action: "disconnect" }),
      });
      const data = (await resp.json()) as {
        ok: boolean;
        settings?: BackupSettingsSafe;
        error?: string;
      };
      if (!resp.ok || !data.ok) {
        toast.error(data.error || "Failed to disconnect Google Drive.");
        return;
      }
      if (data.settings) applySettings(data.settings);
      toast.success("Google Drive disconnected and schedule paused.");
    } finally {
      setSaving(false);
    }
  };

  const runBackupNow = async () => {
    setRunningDrive(true);
    try {
      const resp = await adminAuthedFetch("/api/backups/run", {
        method: "POST",
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify({ action: "drive" }),
      });
      const data = (await resp.json()) as {
        ok: boolean;
        fileName?: string;
        totalRows?: number;
        driveFolderUrl?: string;
        error?: string;
      };
      if (!resp.ok || !data.ok) {
        toast.error(data.error || "Drive backup failed.");
      } else {
        toast.success(
          `Saved ${data.fileName || "backup"} (${data.totalRows ?? 0} rows) to Google Drive.`,
        );
      }
      await loadConfig();
    } catch {
      toast.error("Failed to trigger Drive backup.");
    } finally {
      setRunningDrive(false);
    }
  };

  const downloadInstantBackup = async () => {
    if (selectedTables.length === 0) {
      toast.error("Select at least one table to export.");
      return;
    }
    setDownloading(true);
    try {
      const resp = await adminAuthedFetch("/api/backups/run", {
        method: "POST",
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify({
          action: "download",
          selected_tables: selectedTables,
          encrypt_archives: false,
        }),
      });
      if (!resp.ok) {
        const errData = (await resp.json().catch(() => ({}))) as { error?: string };
        toast.error(errData.error || "Could not export instant backup.");
        return;
      }
      const blob = await resp.blob();
      const fileName = extractFilenameFromHeader(resp.headers.get("content-disposition"));
      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = objectUrl;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(objectUrl);
      toast.success(`Downloaded ${fileName}`);
      await loadConfig();
    } catch {
      toast.error("Failed to download backup archive.");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-espresso/50">
            <HardDrive className="size-3.5" />
            <span>Data Safety & Off-Site Backups</span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight text-espresso sm:text-3xl">
            Automated Google Drive Backups
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-espresso/65">
            Select the exact data tables you want protected. Every night at{" "}
            <strong className="font-semibold text-espresso">12:00 AM PKT (19:00 UTC)</strong>, an
            encrypted snapshot is saved directly inside your Google Drive folder.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void loadConfig()}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-espresso/15 bg-white/75 px-3.5 py-2 text-xs font-medium text-espresso shadow-sm backdrop-blur-md transition hover:bg-white disabled:opacity-60"
          >
            <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => void downloadInstantBackup()}
            disabled={downloading || selectedTables.length === 0}
            className="inline-flex items-center gap-2 rounded-xl border border-espresso/15 bg-white/85 px-4 py-2 text-xs font-semibold text-espresso shadow-sm backdrop-blur-md transition hover:bg-white disabled:opacity-50"
          >
            {downloading ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Download className="size-3.5" />
            )}
            Download Instant (.json.gz)
          </button>
          <button
            type="button"
            onClick={() => void runBackupNow()}
            disabled={runningDrive || !googleConnected}
            className="inline-flex items-center gap-2 rounded-xl bg-espresso px-4 py-2 text-xs font-semibold text-cream shadow-sm transition hover:bg-espresso/90 disabled:opacity-45"
          >
            {runningDrive ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <HardDrive className="size-3.5" />
            )}
            Backup to Drive Now
          </button>
        </div>
      </div>

      {/* Status Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-espresso/10 bg-white/70 p-4 backdrop-blur-xl">
          <div className="flex items-center justify-between text-xs text-espresso/55">
            <span>Google Drive Link</span>
            {googleConnected ? (
              <CheckCircle2 className="size-4 text-emerald-600" />
            ) : (
              <CloudOff className="size-4 text-amber-600" />
            )}
          </div>
          <p className="mt-2 text-lg font-semibold text-espresso">
            {googleConnected ? "Connected" : "Not Connected"}
          </p>
          <p className="mt-0.5 truncate text-xs text-espresso/55">
            {targetEmail || "Add your Gmail below"}
          </p>
        </div>

        <div className="rounded-2xl border border-espresso/10 bg-white/70 p-4 backdrop-blur-xl">
          <div className="flex items-center justify-between text-xs text-espresso/55">
            <span>Nightly Schedule</span>
            <Clock className="size-4 text-espresso/60" />
          </div>
          <p className="mt-2 text-lg font-semibold text-espresso">12:00 AM PKT</p>
          <p className="mt-0.5 text-xs text-espresso/55">
            Daily 19:00 UTC · {enabled ? "Active" : "Paused"}
          </p>
        </div>

        <div className="rounded-2xl border border-espresso/10 bg-white/70 p-4 backdrop-blur-xl">
          <div className="flex items-center justify-between text-xs text-espresso/55">
            <span>Protected Tables</span>
            <ShieldCheck className="size-4 text-espresso/60" />
          </div>
          <p className="mt-2 text-lg font-semibold text-espresso">
            {selectedTables.length} / {BACKUP_TABLE_CATALOG.length}
          </p>
          <p className="mt-0.5 text-xs text-espresso/55">
            {encryptArchives ? "AES-256-GCM Encrypted" : "Compressed Gzip JSON"}
          </p>
        </div>

        <div className="rounded-2xl border border-espresso/10 bg-white/70 p-4 backdrop-blur-xl">
          <div className="flex items-center justify-between text-xs text-espresso/55">
            <span>Last Backup Run</span>
            {lastStatus === "success" ? (
              <CheckCircle2 className="size-4 text-emerald-600" />
            ) : lastStatus === "failed" ? (
              <XCircle className="size-4 text-red-600" />
            ) : (
              <Clock className="size-4 text-espresso/40" />
            )}
          </div>
          <p className="mt-2 text-sm font-semibold text-espresso">{formatDateTime(lastRunAt)}</p>
          <p className="mt-0.5 truncate text-xs text-espresso/55">
            {lastStatus === "failed" && lastError
              ? lastError
              : lastStatus
                ? `Status: ${lastStatus}`
                : "No Drive run recorded yet"}
          </p>
        </div>
      </div>

      {/* Readiness Checklist */}
      {(!dbReady || (envStatus && envStatus.missingEnv.length > 0)) && (
        <div className="rounded-2xl border border-amber-500/25 bg-amber-50/80 p-4 text-sm text-amber-950 backdrop-blur-xl">
          <div className="flex items-start gap-3">
            <TriangleAlert className="mt-0.5 size-5 shrink-0 text-amber-600" />
            <div className="space-y-2">
              <p className="font-semibold">One-time server setup needed for unattended nightly backups</p>
              {!dbReady && (
                <p className="text-xs leading-relaxed text-amber-900">
                  {dbIssue === "migration_pending" ? (
                    <>
                      Backup tables are not visible in Supabase schema cache yet. Run{" "}
                      <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono">supabase/aymo.sql</code>{" "}
                      once in Supabase SQL Editor (it reloads PostgREST schema automatically).
                    </>
                  ) : dbIssue === "db_unconfigured" || (envStatus && !envStatus.supabaseReady) ? (
                    <>
                      <strong>Your SQL tables are already created — this is a server env issue.</strong>{" "}
                      Add <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono">SUPABASE_URL</code> and{" "}
                      <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono">SUPABASE_SECRET_KEY</code>{" "}
                      (or legacy <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono">SUPABASE_SERVICE_ROLE_KEY</code>){" "}
                      to your hosting environment (Vercel/server).
                    </>
                  ) : (
                    <>
                      <strong>Could not reach backup tables:</strong> {dbError || "Check server Supabase credentials or sign in again."}
                    </>
                  )}
                </p>
              )}
              {envStatus && envStatus.missingEnv.length > 0 && (
                <div className="text-xs leading-relaxed text-amber-900">
                  <span className="font-medium">Missing server environment variables: </span>
                  {envStatus.missingEnv.map((key, idx) => (
                    <span key={key}>
                      {idx > 0 ? ", " : ""}
                      <code className="rounded bg-amber-100 px-1.5 py-0.5">{key}</code>
                    </span>
                  ))}
                </div>
              )}
              <p className="text-xs text-amber-900/80">
                Note: You can still use <strong>Download Instant (.json.gz)</strong> above right now
                once Supabase keys are active.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Main Config Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Google Drive & Schedule */}
        <section className="space-y-5 rounded-2xl border border-espresso/10 bg-white/70 p-5 backdrop-blur-xl lg:col-span-5">
          <div className="flex items-center justify-between border-b border-espresso/10 pb-3">
            <div>
              <h2 className="text-base font-semibold text-espresso">1. Destination Google Drive</h2>
              <p className="text-xs text-espresso/60">
                Least-privilege <code className="text-[11px]">drive.file</code> access — only sees
                its own folder.
              </p>
            </div>
            <FolderOpen className="size-4 text-espresso/50" />
          </div>

          <div className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-espresso/80">
                Backup Gmail Address
              </label>
              <input
                type="email"
                value={targetEmail}
                onChange={(e) => setTargetEmail(e.target.value)}
                placeholder="aymo.digital2801@gmail.com"
                className="w-full rounded-xl border border-espresso/15 bg-white/85 px-3.5 py-2.5 text-sm text-espresso outline-none transition focus:border-espresso/40"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-espresso/80">
                Google Drive Folder Name
              </label>
              <input
                type="text"
                value={driveFolderName}
                onChange={(e) => setDriveFolderName(e.target.value)}
                placeholder="AYMO Backups"
                maxLength={80}
                className="w-full rounded-xl border border-espresso/15 bg-white/85 px-3.5 py-2.5 text-sm text-espresso outline-none transition focus:border-espresso/40"
              />
              <p className="mt-1 text-[11px] text-espresso/55">
                Automatically created inside your Drive on the first backup if it does not exist.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void connectGoogleDrive()}
                disabled={connecting}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-espresso px-4 py-2.5 text-xs font-semibold text-cream transition hover:bg-espresso/90 disabled:opacity-50"
              >
                {connecting ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <HardDrive className="size-3.5" />
                )}
                {googleConnected ? "Reconnect Google Drive" : "Connect Google Drive"}
              </button>
              {googleConnected && (
                <button
                  type="button"
                  onClick={() => void disconnectGoogleDrive()}
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50/70 px-3.5 py-2.5 text-xs font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-50"
                >
                  <Unlink className="size-3.5" />
                  Disconnect
                </button>
              )}
            </div>
          </div>

          <div className="border-t border-espresso/10 pt-4">
            <h3 className="text-sm font-semibold text-espresso">2. Schedule & Encryption</h3>

            <div className="mt-3 space-y-3">
              <div className="flex items-center justify-between rounded-xl border border-espresso/10 bg-white/60 px-3.5 py-2.5">
                <div>
                  <p className="text-xs font-semibold text-espresso">Nightly Automatic Run</p>
                  <p className="text-[11px] text-espresso/55">Every night at 12:00 AM PKT (19:00 UTC)</p>
                </div>
                <label className="relative inline-flex cursor-pointer items-center">
                  <input
                    type="checkbox"
                    checked={enabled}
                    onChange={(e) => setEnabled(e.target.checked)}
                    className="peer sr-only"
                  />
                  <div className="h-6 w-11 rounded-full bg-espresso/20 transition after:absolute after:left-0.5 after:top-0.5 after:size-5 after:rounded-full after:bg-white after:transition peer-checked:bg-emerald-600 peer-checked:after:translate-x-5" />
                </label>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-espresso/10 bg-white/60 px-3.5 py-2.5">
                <div className="flex items-center gap-2">
                  <Lock className="size-4 text-espresso/60" />
                  <div>
                    <p className="text-xs font-semibold text-espresso">Encrypt Archives (AES-256-GCM)</p>
                    <p className="text-[11px] text-espresso/55">
                      Protects client records even if Drive is shared
                    </p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={encryptArchives}
                  onChange={(e) => setEncryptArchives(e.target.checked)}
                  className="size-4 accent-espresso"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-espresso/80">
                  Keep Drive Backups For
                </label>
                <select
                  value={retentionDays}
                  onChange={(e) => setRetentionDays(Number(e.target.value))}
                  className="w-full rounded-xl border border-espresso/15 bg-white/85 px-3.5 py-2.5 text-sm text-espresso outline-none focus:border-espresso/40"
                >
                  {RETENTION_OPTIONS.map((days) => (
                    <option key={days} value={days}>
                      {days} days (auto-prunes older snapshots)
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={() => void saveSettings()}
                disabled={saving || !dbReady}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-espresso/20 bg-white px-4 py-2.5 text-xs font-semibold text-espresso shadow-sm transition hover:bg-cream/60 disabled:opacity-50"
              >
                {saving ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />}
                Save Settings
              </button>
            </div>
          </div>
        </section>

        {/* Right: Table Selection */}
        <section className="rounded-2xl border border-espresso/10 bg-white/70 p-5 backdrop-blur-xl lg:col-span-7">
          <div className="flex flex-col gap-3 border-b border-espresso/10 pb-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-espresso">3. Select Data to Back Up</h2>
              <p className="text-xs text-espresso/60">
                {selectedTables.length} of {BACKUP_TABLE_CATALOG.length} tables selected for every
                snapshot.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedTables(BACKUP_TABLE_CATALOG.map((t) => t.table))}
                className="rounded-lg border border-espresso/15 bg-white/80 px-2.5 py-1 text-[11px] font-medium text-espresso hover:bg-white"
              >
                Select All
              </button>
              <button
                type="button"
                onClick={() => setSelectedTables([...DEFAULT_BACKUP_TABLES])}
                className="rounded-lg border border-espresso/15 bg-white/80 px-2.5 py-1 text-[11px] font-medium text-espresso hover:bg-white"
              >
                Defaults
              </button>
              <button
                type="button"
                onClick={() => setSelectedTables([])}
                className="rounded-lg border border-espresso/15 bg-white/80 px-2.5 py-1 text-[11px] font-medium text-espresso hover:bg-white"
              >
                Clear
              </button>
            </div>
          </div>

          <div className="mt-4 max-h-[540px] space-y-5 overflow-y-auto pr-1">
            {groupedCatalog.map(({ group, items }) => {
              const groupTables = items.map((i) => i.table);
              const allChecked = groupTables.every((t) => selectedTables.includes(t));
              const selectedCount = groupTables.filter((t) => selectedTables.includes(t)).length;
              return (
                <div key={group} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold uppercase tracking-[0.1em] text-espresso/65">
                      {group} ({selectedCount}/{items.length})
                    </h3>
                    <button
                      type="button"
                      onClick={() => toggleGroup(groupTables)}
                      className="text-[11px] font-medium text-espresso/70 underline-offset-2 hover:underline"
                    >
                      {allChecked ? "Unselect group" : "Select group"}
                    </button>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {items.map((item) => {
                      const checked = selectedTables.includes(item.table);
                      return (
                        <label
                          key={item.table}
                          className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-2.5 transition ${
                            checked
                              ? "border-espresso/30 bg-white/95 shadow-sm"
                              : "border-espresso/10 bg-white/45 hover:bg-white/75"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleTable(item.table)}
                            className="mt-0.5 size-4 shrink-0 accent-espresso"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-espresso">
                              {item.label}
                            </p>
                            <p className="truncate text-[11px] text-espresso/55">
                              {item.description}
                            </p>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Backup History */}
      <section className="overflow-hidden rounded-2xl border border-espresso/10 bg-white/70 backdrop-blur-xl">
        <div className="flex items-center justify-between border-b border-espresso/10 px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-espresso">Recent Backup History</h2>
            <p className="text-xs text-espresso/60">
              Latest nightly cron jobs, manual Drive uploads, and instant downloads.
            </p>
          </div>
          <span className="text-xs font-medium text-espresso/55">{logs.length} records</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead className="border-b border-espresso/10 bg-espresso/[0.03] uppercase tracking-[0.08em] text-espresso/55">
              <tr>
                <th className="px-4 py-3 font-semibold">Date & Time (PKT)</th>
                <th className="px-4 py-3 font-semibold">Trigger</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Rows</th>
                <th className="px-4 py-3 font-semibold">Size</th>
                <th className="px-4 py-3 font-semibold">File / Drive Link</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-espresso/10">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-espresso/55">
                    <Loader2 className="mx-auto mb-2 size-4 animate-spin" />
                    Loading backup logs…
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-espresso/55">
                    No backups recorded yet. Run an instant download or connect Google Drive to
                    create your first snapshot.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-white/60">
                    <td className="px-4 py-3 text-espresso">{formatDateTime(log.created_at)}</td>
                    <td className="px-4 py-3 capitalize text-espresso/75">{log.triggered_by}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          log.status === "success"
                            ? "bg-emerald-500/15 text-emerald-800"
                            : log.status === "failed"
                              ? "bg-red-500/15 text-red-700"
                              : "bg-espresso/10 text-espresso/70"
                        }`}
                      >
                        {log.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-espresso/75">{log.total_rows ?? "—"}</td>
                    <td className="px-4 py-3 text-espresso/75">{formatBytes(log.file_size_bytes)}</td>
                    <td className="px-4 py-3">
                      {log.drive_folder_url ? (
                        <a
                          href={log.drive_folder_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-espresso underline-offset-2 hover:underline"
                        >
                          <span className="max-w-[240px] truncate">
                            {log.file_name || "Open Drive folder"}
                          </span>
                          <ExternalLink className="size-3 shrink-0" />
                        </a>
                      ) : log.error_message ? (
                        <span className="text-red-700">{log.error_message}</span>
                      ) : (
                        <span className="text-espresso/70">{log.file_name || "—"}</span>
                      )}
                    </td>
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
