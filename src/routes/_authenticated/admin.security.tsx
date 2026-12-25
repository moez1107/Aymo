import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import {
  CheckCircle2,
  Clock,
  Fingerprint,
  Laptop,
  Loader2,
  LogOut,
  Plus,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import { adminAuthedFetch } from "@/lib/admin-auth-fetch";
import { isPasskeySupported, registerAdminPasskey } from "@/lib/passkey-client";
import { confirmAction } from "@/components/ui/confirm-dialog";
import {
  formatRemainingTrust,
  useAdminSecurity,
} from "@/components/admin/AdminSecurityProvider";

export const Route = createFileRoute("/_authenticated/admin/security")({
  head: () => ({
    meta: [
      { title: "Security, Passkeys & 2FA — AYMO DIGITAL Admin" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminSecurityPage,
});

function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat("en-PK", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Karachi",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function AdminSecurityPage() {
  const { state, refresh, requestStepUp } = useAdminSecurity();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [passkeyLabel, setPasskeyLabel] = useState("");
  const [addingPasskey, setAddingPasskey] = useState(false);

  const addPasskey = async () => {
    if (!state.passkeysReady) {
      toast.error("Run supabase/admin-passkeys.sql in Supabase SQL Editor first.");
      return;
    }
    setAddingPasskey(true);
    try {
      const label = passkeyLabel.trim() || state.currentDevice?.deviceLabel || "My Device";
      const res = await registerAdminPasskey({ deviceLabel: label });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setPasskeyLabel("");
      toast.success(`Passkey "${res.deviceLabel}" added! Next time just unlock with Fingerprint / Face ID.`);
      await refresh();
    } finally {
      setAddingPasskey(false);
    }
  };

  const deletePasskey = async (id: string, label: string) => {
    const ok = await confirmAction({
      title: "Remove passkey?",
      description: `Remove "${label}"? You won't be able to approve 2FA with that device's biometric lock anymore.`,
      confirmLabel: "Remove Passkey",
      destructive: true,
    });
    if (!ok) return;

    const stepUpToken = await requestStepUp({
      action: "security_settings",
      title: "Verify Passkey Removal",
      description: "Approve with your Passkey or Dual-2FA to remove this passkey.",
    });
    if (!stepUpToken) return;

    setBusyId(`pk-${id}`);
    try {
      const resp = await adminAuthedFetch("/api/admin-security/passkeys", {
        method: "POST",
        headers: {
          "x-admin-stepup": stepUpToken,
          "content-type": "application/json",
        },
        body: JSON.stringify({ action: "delete", passkeyId: id }),
      });
      const json = (await resp.json()) as { ok: boolean; error?: string };
      if (!resp.ok || !json.ok) {
        toast.error(json.error || "Could not remove passkey.");
        return;
      }
      toast.success("Passkey removed.");
      await refresh();
    } finally {
      setBusyId(null);
    }
  };

  const revokeDevice = async (deviceId: string, label: string) => {
    const ok = await confirmAction({
      title: "Revoke trusted device?",
      description: `${label} will immediately be asked to verify again with Passkey or Dual-2FA.`,
      confirmLabel: "Revoke Device",
      destructive: true,
    });
    if (!ok) return;

    const stepUpToken = await requestStepUp({
      action: "security_settings",
      title: "Verify Device Revocation",
      description: "Approve with Passkey or Dual-2FA to revoke this trusted admin device.",
    });
    if (!stepUpToken) return;

    setBusyId(deviceId);
    try {
      const resp = await adminAuthedFetch("/api/admin-security/devices", {
        method: "POST",
        headers: {
          "x-admin-stepup": stepUpToken,
          "content-type": "application/json",
        },
        body: JSON.stringify({ action: "revoke_one", deviceId }),
      });
      const json = (await resp.json()) as { ok: boolean; error?: string };
      if (!resp.ok || !json.ok) {
        toast.error(json.error || "Could not revoke device.");
        return;
      }
      toast.success("Device revoked.");
      await refresh();
    } finally {
      setBusyId(null);
    }
  };

  const revokeAllOthers = async () => {
    const ok = await confirmAction({
      title: "Revoke all other devices?",
      description:
        "Every other browser will be logged out of admin trust and asked to verify again.",
      confirmLabel: "Revoke Others",
      destructive: true,
    });
    if (!ok) return;

    const stepUpToken = await requestStepUp({
      action: "security_settings",
      title: "Verify Bulk Revocation",
      description: "Approve with Passkey or Dual-2FA to revoke all other trusted devices.",
    });
    if (!stepUpToken) return;

    setBusyId("all");
    try {
      const resp = await adminAuthedFetch("/api/admin-security/devices", {
        method: "POST",
        headers: {
          "x-admin-stepup": stepUpToken,
          "content-type": "application/json",
        },
        body: JSON.stringify({ action: "revoke_others" }),
      });
      const json = (await resp.json()) as { ok: boolean; revokedCount?: number; error?: string };
      if (!resp.ok || !json.ok) {
        toast.error(json.error || "Could not revoke devices.");
        return;
      }
      toast.success(`Revoked ${json.revokedCount ?? 0} other trusted device(s).`);
      await refresh();
    } finally {
      setBusyId(null);
    }
  };

  const activeDevices = state.devices.filter((d) => d.is_active);
  const remaining = formatRemainingTrust(state.trustExpiresAt);
  const supported = isPasskeySupported();

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-espresso/50">
            <ShieldCheck className="size-3.5" />
            <span>Admin Protection</span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight text-espresso sm:text-3xl">
            Security, Passkeys & 2FA
          </h1>
          <p className="mt-1 text-sm text-espresso/65">
            Approve instantly with your phone&apos;s Fingerprint / Face ID / Lock (Passkey). Dynamic IP changes no longer force repeated OTP checks, and trusted devices stay verified for 30 days.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void refresh()}
          className="inline-flex items-center gap-2 rounded-xl border border-espresso/15 bg-white/80 px-4 py-2 text-xs font-semibold text-espresso shadow-sm backdrop-blur-md hover:bg-white"
        >
          <RefreshCw className="size-3.5" />
          Refresh Status
        </button>
      </div>

      {/* Overview Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-espresso/10 bg-white/70 p-4 backdrop-blur-xl">
          <div className="flex items-center justify-between text-xs text-espresso/55">
            <span>Passkeys</span>
            <Fingerprint className="size-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-lg font-semibold text-espresso">
            {state.passkeyCount} Saved
          </p>
          <p className="mt-0.5 text-xs text-espresso/55">Fingerprint · Face ID · PIN</p>
        </div>

        <div className="rounded-2xl border border-espresso/10 bg-white/70 p-4 backdrop-blur-xl">
          <div className="flex items-center justify-between text-xs text-espresso/55">
            <span>2FA Protection</span>
            {state.enrolled ? (
              <CheckCircle2 className="size-4 text-emerald-600" />
            ) : (
              <TriangleAlert className="size-4 text-amber-600" />
            )}
          </div>
          <p className="mt-2 text-lg font-semibold text-espresso">
            {state.enrolled ? "Active" : "Setup Pending"}
          </p>
          <p className="mt-0.5 text-xs text-espresso/55">
            {state.passkeyCount > 0 && state.totpEnrolled
              ? "Passkey + Authenticator/OTP"
              : state.passkeyCount > 0
                ? "Passkey Biometric"
                : "Authenticator + Email OTP"}
          </p>
        </div>

        <div className="rounded-2xl border border-espresso/10 bg-white/70 p-4 backdrop-blur-xl">
          <div className="flex items-center justify-between text-xs text-espresso/55">
            <span>Device Trust</span>
            <Clock className="size-4 text-espresso/60" />
          </div>
          <p className="mt-2 text-lg font-semibold text-espresso">{remaining || "—"}</p>
          <p className="mt-0.5 text-xs text-espresso/55">30-day device trust (IP change safe)</p>
        </div>

        <div className="rounded-2xl border border-espresso/10 bg-white/70 p-4 backdrop-blur-xl">
          <div className="flex items-center justify-between text-xs text-espresso/55">
            <span>Trusted Devices</span>
            <Laptop className="size-4 text-espresso/60" />
          </div>
          <p className="mt-2 text-lg font-semibold text-espresso">{activeDevices.length} Active</p>
          <p className="mt-0.5 text-xs text-espresso/55">
            Current IP: {state.currentDevice?.ipPreview || "—"}
          </p>
        </div>
      </div>

      {/* Passkeys Management Card */}
      <section className="overflow-hidden rounded-2xl border border-emerald-500/25 bg-white/80 backdrop-blur-xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-espresso/10 px-5 py-4">
          <div className="flex items-start gap-3">
            <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-emerald-600 text-white">
              <Fingerprint className="size-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-espresso">
                Passkeys (Phone Lock, Fingerprint, Face ID, PIN)
              </h2>
              <p className="text-xs text-espresso/65">
                Approve admin login and sensitive actions in one tap — no more typing Authenticator or Email OTP codes every time.
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-4 p-5">
          {!state.passkeysReady ? (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950">
              <p className="font-semibold">One-time database setup needed for Passkeys</p>
              <p className="mt-1 leading-relaxed">
                Run <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono">supabase/admin-passkeys.sql</code> once in Supabase SQL Editor, then click <strong>Refresh Status</strong>.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <input
                type="text"
                value={passkeyLabel}
                onChange={(e) => setPasskeyLabel(e.target.value)}
                placeholder={`Name (e.g. ${state.currentDevice?.deviceLabel || "My iPhone / Laptop"})`}
                maxLength={80}
                className="flex-1 rounded-xl border border-espresso/20 bg-white px-3.5 py-2.5 text-xs text-espresso outline-none focus:border-emerald-600"
              />
              <button
                type="button"
                onClick={() => void addPasskey()}
                disabled={addingPasskey || !supported}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
              >
                {addingPasskey ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Plus className="size-4" />
                )}
                Add Passkey on This Device
              </button>
            </div>
          )}

          {!supported && (
            <p className="text-xs text-amber-800">
              This browser does not appear to support WebAuthn Passkeys. Try Chrome, Safari, or Edge on your phone or laptop.
            </p>
          )}

          {state.passkeys.length > 0 && (
            <div className="divide-y divide-espresso/10 rounded-xl border border-espresso/10 bg-white">
              {state.passkeys.map((pk) => (
                <div key={pk.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs">
                  <div className="flex items-center gap-3">
                    <Smartphone className="size-4 text-emerald-700" />
                    <div>
                      <p className="font-semibold text-espresso">
                        {pk.device_label}
                        {pk.backed_up && (
                          <span className="ml-2 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                            Synced
                          </span>
                        )}
                      </p>
                      <p className="text-[11px] text-espresso/55">
                        Added {formatDate(pk.created_at)} · Last used {formatDate(pk.last_used_at)}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void deletePasskey(pk.id, pk.device_label)}
                    disabled={busyId === `pk-${pk.id}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                  >
                    {busyId === `pk-${pk.id}` ? (
                      <Loader2 className="size-3 animate-spin" />
                    ) : (
                      <Trash2 className="size-3" />
                    )}
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Trusted Devices Table */}
      <section className="overflow-hidden rounded-2xl border border-espresso/10 bg-white/70 backdrop-blur-xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-espresso/10 px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-espresso">Trusted Devices</h2>
            <p className="text-xs text-espresso/60">
              Matched by encrypted device cookie (so switching Wi-Fi / mobile data IP won&apos;t lock you out). Each device expires after 30 days.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void revokeAllOthers()}
            disabled={busyId === "all" || activeDevices.length <= 1}
            className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50/75 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-45"
          >
            {busyId === "all" ? <Loader2 className="size-3.5 animate-spin" /> : <LogOut className="size-3.5" />}
            Revoke All Other Devices
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead className="border-b border-espresso/10 bg-espresso/[0.03] uppercase tracking-[0.08em] text-espresso/55">
              <tr>
                <th className="px-4 py-3 font-semibold">Device</th>
                <th className="px-4 py-3 font-semibold">Last IP</th>
                <th className="px-4 py-3 font-semibold">Last Seen</th>
                <th className="px-4 py-3 font-semibold">Trust Expires (30d)</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 text-right font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-espresso/10">
              {state.devices.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-espresso/55">
                    No trusted devices recorded yet.
                  </td>
                </tr>
              ) : (
                state.devices.map((d) => (
                  <tr key={d.id} className="hover:bg-white/60">
                    <td className="px-4 py-3 font-medium text-espresso">
                      {d.device_label}
                      {d.is_current && (
                        <span className="ml-2 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                          This device
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-espresso/75">{d.ip_preview}</td>
                    <td className="px-4 py-3 text-espresso/75">{formatDate(d.last_seen_at)}</td>
                    <td className="px-4 py-3 text-espresso/75">{formatDate(d.expires_at)}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          d.revoked_at
                            ? "bg-red-500/15 text-red-700"
                            : d.is_active
                              ? "bg-emerald-500/15 text-emerald-800"
                              : "bg-espresso/10 text-espresso/65"
                        }`}
                      >
                        {d.revoked_at ? "Revoked" : d.is_active ? "Active" : "Expired"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {!d.revoked_at && d.is_active ? (
                        <button
                          type="button"
                          onClick={() => void revokeDevice(d.id, `${d.device_label} (${d.ip_preview})`)}
                          disabled={busyId === d.id}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                        >
                          {busyId === d.id ? (
                            <Loader2 className="size-3 animate-spin" />
                          ) : (
                            <Trash2 className="size-3" />
                          )}
                          Revoke
                        </button>
                      ) : (
                        <span className="text-espresso/40">—</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Audit Log */}
      <section className="overflow-hidden rounded-2xl border border-espresso/10 bg-white/70 backdrop-blur-xl">
        <div className="flex items-center justify-between border-b border-espresso/10 px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-espresso">Security Activity Log</h2>
            <p className="text-xs text-espresso/60">
              Every passkey login, OTP request, device verification, failed check, and critical action approval.
            </p>
          </div>
          <span className="text-xs text-espresso/55">{state.logs.length} events</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead className="border-b border-espresso/10 bg-espresso/[0.03] uppercase tracking-[0.08em] text-espresso/55">
              <tr>
                <th className="px-4 py-3 font-semibold">Time (PKT)</th>
                <th className="px-4 py-3 font-semibold">Event</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Device / IP</th>
                <th className="px-4 py-3 font-semibold">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-espresso/10">
              {state.logs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-espresso/55">
                    No security events logged yet.
                  </td>
                </tr>
              ) : (
                state.logs.map((log) => (
                  <tr key={log.id} className="hover:bg-white/60">
                    <td className="px-4 py-3 text-espresso">{formatDate(log.created_at)}</td>
                    <td className="px-4 py-3 font-mono text-[11px] text-espresso">
                      {log.event_type}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          log.status === "success"
                            ? "bg-emerald-500/15 text-emerald-800"
                            : log.status === "failed" || log.status === "blocked"
                              ? "bg-red-500/15 text-red-700"
                              : "bg-espresso/10 text-espresso/75"
                        }`}
                      >
                        {log.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-espresso/70">
                      {log.device_label} · {log.ip_preview}
                    </td>
                    <td className="px-4 py-3 text-espresso/70">{log.detail || "—"}</td>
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
