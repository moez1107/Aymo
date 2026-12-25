import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";
import {
  CheckCircle2,
  Clock,
  Fingerprint,
  KeyRound,
  Loader2,
  Mail,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  TriangleAlert,
  X,
} from "lucide-react";
import { adminAuthedFetch, classifyDbError, getValidBearerToken, type DbIssueKind } from "@/lib/admin-auth-fetch";
import { isPasskeySupported, registerAdminPasskey, verifyAdminPasskey } from "@/lib/passkey-client";

export interface SecurityDeviceInfo {
  id: string;
  ip_preview: string;
  device_label: string;
  verified_at: string;
  last_seen_at: string;
  expires_at: string;
  revoked_at: string | null;
  is_current: boolean;
  is_active: boolean;
}

export interface SecurityLogInfo {
  id: string;
  event_type: string;
  status: string;
  ip_preview: string;
  device_label: string;
  detail: string | null;
  created_at: string;
}

export interface PasskeyInfo {
  id: string;
  device_label: string;
  device_type: string;
  backed_up: boolean;
  last_used_at: string | null;
  created_at: string;
}

export interface AdminSecurityState {
  loading: boolean;
  dbReady: boolean;
  dbIssue: DbIssueKind;
  dbError: string | null;
  env: { supabaseReady: boolean; emailOtpReady: boolean; secretConfigured: boolean };
  email: string;
  enrolled: boolean;
  totpEnrolled: boolean;
  enrolledAt: string | null;
  trusted: boolean;
  reason: string;
  trustExpiresAt: string | null;
  currentDevice: { deviceLabel: string; ipPreview: string } | null;
  passkeysReady: boolean;
  passkeys: PasskeyInfo[];
  passkeyCount: number;
  devices: SecurityDeviceInfo[];
  logs: SecurityLogInfo[];
}

interface PendingStepUp {
  action: string;
  title: string;
  description: string;
  resolve: (token: string | null) => void;
}

interface AdminSecurityContextValue {
  state: AdminSecurityState;
  refresh: () => Promise<void>;
  requestStepUp: (options: {
    action: string;
    title: string;
    description: string;
  }) => Promise<string | null>;
}

const DEFAULT_STATE: AdminSecurityState = {
  loading: true,
  dbReady: true,
  dbIssue: "none",
  dbError: null,
  env: { supabaseReady: true, emailOtpReady: true, secretConfigured: true },
  email: "",
  enrolled: false,
  totpEnrolled: false,
  enrolledAt: null,
  trusted: false,
  reason: "loading",
  trustExpiresAt: null,
  currentDevice: null,
  passkeysReady: false,
  passkeys: [],
  passkeyCount: 0,
  devices: [],
  logs: [],
};

const AdminSecurityContext = createContext<AdminSecurityContextValue>({
  state: DEFAULT_STATE,
  refresh: async () => {},
  requestStepUp: async () => null,
});

export function useAdminSecurity(): AdminSecurityContextValue {
  return useContext(AdminSecurityContext);
}

export function formatRemainingTrust(expiresAt: string | null): string | null {
  if (!expiresAt) return null;
  const diffMs = new Date(expiresAt).getTime() - Date.now();
  if (!Number.isFinite(diffMs) || diffMs <= 0) return "Expired";
  const hours = Math.floor(diffMs / 3_600_000);
  if (hours >= 24) {
    const days = Math.floor(hours / 24);
    const remHours = hours % 24;
    return `${days}d ${remHours}h left`;
  }
  const mins = Math.max(1, Math.floor((diffMs % 3_600_000) / 60_000));
  return hours > 0 ? `${hours}h ${mins}m left` : `${mins}m left`;
}

async function getBearer(): Promise<string | null> {
  return getValidBearerToken(false);
}

/** Shared OTP + TOTP dual-factor verification inputs */
function DualFactorInputs({
  purpose,
  totpCode,
  onTotpChange,
  emailCode,
  onEmailCodeChange,
  challengeId,
  onChallengeId,
  emailOtpReady,
  targetEmail,
}: {
  purpose: "login" | "enroll" | "step_up";
  totpCode: string;
  onTotpChange: (v: string) => void;
  emailCode: string;
  onEmailCodeChange: (v: string) => void;
  challengeId: string;
  onChallengeId: (id: string) => void;
  emailOtpReady: boolean;
  targetEmail: string;
}) {
  const [sendingOtp, setSendingOtp] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [maskedEmail, setMaskedEmail] = useState("");
  const [otpError, setOtpError] = useState<string | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const sendOtp = async () => {
    setSendingOtp(true);
    setOtpError(null);
    try {
      const token = await getBearer();
      if (!token) return;
      const resp = await fetch("/api/admin-security/otp", {
        method: "POST",
        credentials: "include",
        headers: {
          Authorization: `Bearer ${token}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({ purpose }),
      });
      const data = (await resp.json()) as {
        ok: boolean;
        challengeId?: string;
        maskedEmail?: string;
        error?: string;
      };
      if (!resp.ok || !data.ok || !data.challengeId) {
        const msg = data.error || "Could not send Email OTP.";
        setOtpError(msg);
        toast.error(msg);
        return;
      }
      onChallengeId(data.challengeId);
      setMaskedEmail(data.maskedEmail || targetEmail);
      setCooldown(45);
      toast.success(`6-digit OTP sent to ${data.maskedEmail || targetEmail}`);
    } catch {
      setOtpError("Network error while sending Email OTP.");
    } finally {
      setSendingOtp(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Factor 1: Google Authenticator */}
      <div>
        <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-espresso">
          <Smartphone className="size-3.5 text-espresso/65" />
          Google Authenticator Code (6 digits)
        </label>
        <input
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          value={totpCode}
          onChange={(e) => onTotpChange(e.target.value.replace(/\D/g, "").slice(0, 6))}
          placeholder="000000"
          className="w-full rounded-xl border border-espresso/20 bg-white px-4 py-2.5 text-center font-mono text-lg font-semibold tracking-[0.45em] text-espresso outline-none transition focus:border-espresso"
        />
      </div>

      {/* Factor 2: Email OTP */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <label className="flex items-center gap-1.5 text-xs font-semibold text-espresso">
            <Mail className="size-3.5 text-espresso/65" />
            Email OTP Code (6 digits)
          </label>
          <button
            type="button"
            onClick={() => void sendOtp()}
            disabled={sendingOtp || cooldown > 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-espresso/20 bg-white px-2.5 py-1 text-[11px] font-semibold text-espresso transition hover:bg-cream disabled:opacity-50"
          >
            {sendingOtp ? <Loader2 className="size-3 animate-spin" /> : <Mail className="size-3" />}
            {cooldown > 0
              ? `Resend (${cooldown}s)`
              : challengeId
                ? "Resend OTP"
                : "Send Email OTP"}
          </button>
        </div>

        <input
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          value={emailCode}
          onChange={(e) => onEmailCodeChange(e.target.value.replace(/\D/g, "").slice(0, 6))}
          placeholder="000000"
          className="w-full rounded-xl border border-espresso/20 bg-white px-4 py-2.5 text-center font-mono text-lg font-semibold tracking-[0.45em] text-espresso outline-none transition focus:border-espresso"
        />

        {challengeId && maskedEmail && (
          <p className="text-[11px] text-emerald-700">
            OTP sent to <strong>{maskedEmail}</strong> (expires in 10 minutes).
          </p>
        )}
        {!emailOtpReady && (
          <p className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-900">
            Email OTP requires <code className="font-mono">RESEND_API_KEY</code> in server environment variables.
          </p>
        )}
        {otpError && <p className="text-[11px] text-red-700">{otpError}</p>}
      </div>
    </div>
  );
}

export function AdminSecurityProvider({
  onSignOut,
  children,
}: {
  onSignOut: () => void;
  children: ReactNode;
}) {
  const [state, setState] = useState<AdminSecurityState>(DEFAULT_STATE);
  const [pendingStepUp, setPendingStepUp] = useState<PendingStepUp | null>(null);
  // In-memory cache of short-lived step-up tokens (never stored in localStorage/sessionStorage)
  const stepUpCacheRef = useRef<Map<string, { token: string; expiresAt: number }>>(new Map());

  // Enrollment state
  const [enrollQr, setEnrollQr] = useState<string | null>(null);
  const [enrollKey, setEnrollKey] = useState<string | null>(null);
  const [enrollBusy, setEnrollBusy] = useState(false);

  // Shared challenge form state for Gate
  const [totpCode, setTotpCode] = useState("");
  const [emailCode, setEmailCode] = useState("");
  const [challengeId, setChallengeId] = useState("");
  const [gateBusy, setGateBusy] = useState(false);
  const [gateError, setGateError] = useState<string | null>(null);
  const [canResetTotp, setCanResetTotp] = useState(false);

  // Step-up modal state
  const [modalTotp, setModalTotp] = useState("");
  const [modalEmail, setModalEmail] = useState("");
  const [modalChallengeId, setModalChallengeId] = useState("");
  const [modalBusy, setModalBusy] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [passkeyBusy, setPasskeyBusy] = useState(false);
  const [showOtpFallback, setShowOtpFallback] = useState(false);

  const refresh = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true }));
    try {
      const resp = await adminAuthedFetch("/api/admin-security/status", {
        credentials: "include",
      });
      const data = (await resp.json().catch(() => ({}))) as Partial<AdminSecurityState> & {
        ok?: boolean;
        error?: string;
        dbIssue?: DbIssueKind;
      };
      if (!resp.ok || !data.ok) {
        const msg = data.error || `Security check returned HTTP ${resp.status}.`;
        setState({
          ...DEFAULT_STATE,
          loading: false,
          dbReady: false,
          dbIssue: classifyDbError(msg),
          dbError: msg,
          reason: resp.status === 401 ? "auth_session_error" : "api_error",
          env: {
            supabaseReady: resp.status !== 503,
            emailOtpReady: false,
            secretConfigured: false,
          },
        });
        return;
      }
      setState({
        loading: false,
        dbReady: Boolean(data.dbReady),
        dbIssue: data.dbIssue ?? (data.dbReady ? "none" : classifyDbError(data.dbError)),
        dbError: data.dbError ?? null,
        env: data.env ?? DEFAULT_STATE.env,
        email: data.email ?? "",
        enrolled: Boolean(data.enrolled),
        totpEnrolled: Boolean(data.totpEnrolled),
        enrolledAt: data.enrolledAt ?? null,
        trusted: Boolean(data.trusted),
        reason: data.reason ?? "ok",
        trustExpiresAt: data.trustExpiresAt ?? null,
        currentDevice: data.currentDevice ?? null,
        passkeysReady: Boolean(data.passkeysReady),
        passkeys: Array.isArray(data.passkeys) ? data.passkeys : [],
        passkeyCount: Number(data.passkeyCount ?? 0),
        devices: Array.isArray(data.devices) ? data.devices : [],
        logs: Array.isArray(data.logs) ? data.logs : [],
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Network error checking admin security.";
      setState({
        ...DEFAULT_STATE,
        loading: false,
        dbReady: false,
        dbIssue: "db_error",
        dbError: msg,
        reason: "network_error",
      });
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  // Enforce automatic lock right when the 3-day ceiling expires while tab stays open
  useEffect(() => {
    if (!state.trusted || !state.trustExpiresAt) return;
    const msLeft = new Date(state.trustExpiresAt).getTime() - Date.now();
    if (msLeft <= 0) {
      void refresh();
      return;
    }
    const capped = Math.min(msLeft + 1000, 2_147_000_000);
    const timer = setTimeout(() => {
      toast.warning("Your 30-day admin session expired. Please verify again with Passkey or 2FA.");
      void refresh();
    }, capped);
    return () => clearTimeout(timer);
  }, [refresh, state.trustExpiresAt, state.trusted]);

  const requestStepUp = useCallback(
    async (options: { action: string; title: string; description: string }): Promise<string | null> => {
      // If DB migration isn't run yet or 2FA not enrolled yet, allow gracefully (no deadlock)
      if (!state.dbReady || !state.enrolled) {
        return "pre-enrollment";
      }
      const cached = stepUpCacheRef.current.get(options.action);
      if (cached && cached.expiresAt > Date.now() + 10_000) {
        return cached.token;
      }
      setModalTotp("");
      setModalEmail("");
      setModalChallengeId("");
      setModalError(null);
      return new Promise<string | null>((resolve) => {
        setPendingStepUp({
          action: options.action,
          title: options.title,
          description: options.description,
          resolve,
        });
      });
    },
    [state.dbReady, state.enrolled],
  );

  const closeStepUpModal = (token: string | null) => {
    if (pendingStepUp) pendingStepUp.resolve(token);
    setPendingStepUp(null);
    setModalTotp("");
    setModalEmail("");
    setModalChallengeId("");
    setModalError(null);
  };

  const submitStepUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingStepUp) return;
    if (modalTotp.length !== 6 || modalEmail.length !== 6 || !modalChallengeId) {
      setModalError("Request Email OTP and enter both 6-digit codes.");
      return;
    }
    setModalBusy(true);
    setModalError(null);
    try {
      const token = await getBearer();
      if (!token) return;
      const resp = await fetch("/api/admin-security/verify", {
        method: "POST",
        credentials: "include",
        headers: {
          Authorization: `Bearer ${token}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          purpose: "step_up",
          action: pendingStepUp.action,
          totpCode: modalTotp,
          emailCode: modalEmail,
          challengeId: modalChallengeId,
        }),
      });
      const data = (await resp.json()) as {
        ok: boolean;
        stepUpToken?: string;
        expiresInSeconds?: number;
        error?: string;
      };
      if (!resp.ok || !data.ok || !data.stepUpToken) {
        setModalError(data.error || "Verification failed.");
        return;
      }
      const ttl = (data.expiresInSeconds ?? 300) * 1000;
      stepUpCacheRef.current.set(pendingStepUp.action, {
        token: data.stepUpToken,
        expiresAt: Date.now() + ttl,
      });
      toast.success("Dual-2FA approved (valid for 5 minutes).");
      closeStepUpModal(data.stepUpToken);
    } catch {
      setModalError("Could not reach security verification server.");
    } finally {
      setModalBusy(false);
    }
  };

  const startEnrollment = async () => {
    setEnrollBusy(true);
    setGateError(null);
    try {
      const token = await getBearer();
      if (!token) return;
      const resp = await fetch("/api/admin-security/enroll", {
        method: "POST",
        credentials: "include",
        headers: {
          Authorization: `Bearer ${token}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({ action: "init" }),
      });
      const data = (await resp.json()) as {
        ok: boolean;
        qrDataUrl?: string;
        manualKey?: string;
        error?: string;
      };
      if (!resp.ok || !data.ok || !data.qrDataUrl) {
        setGateError(data.error || "Could not initialize Google Authenticator setup.");
        return;
      }
      setEnrollQr(data.qrDataUrl);
      setEnrollKey(data.manualKey || null);
    } catch {
      setGateError("Network error while creating Authenticator QR code.");
    } finally {
      setEnrollBusy(false);
    }
  };

  const confirmEnrollment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (totpCode.length !== 6 || emailCode.length !== 6 || !challengeId) {
      setGateError("Send Email OTP and enter both 6-digit codes to activate Dual-2FA.");
      return;
    }
    setGateBusy(true);
    setGateError(null);
    try {
      const token = await getBearer();
      if (!token) return;
      const resp = await fetch("/api/admin-security/enroll", {
        method: "POST",
        credentials: "include",
        headers: {
          Authorization: `Bearer ${token}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          action: "confirm",
          totpCode,
          emailCode,
          challengeId,
        }),
      });
      const data = (await resp.json()) as { ok: boolean; error?: string };
      if (!resp.ok || !data.ok) {
        setGateError(data.error || "Activation failed.");
        return;
      }
      setTotpCode("");
      setEmailCode("");
      setChallengeId("");
      toast.success("Admin Dual-2FA activated! This device is trusted for 3 days.");
      await refresh();
    } catch {
      setGateError("Network error while activating 2FA.");
    } finally {
      setGateBusy(false);
    }
  };

  const verifyLoginChallenge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (totpCode.length !== 6 || emailCode.length !== 6 || !challengeId) {
      setGateError("Send Email OTP and enter both 6-digit codes.");
      return;
    }
    setGateBusy(true);
    setGateError(null);
    try {
      const token = await getBearer();
      if (!token) return;
      const resp = await fetch("/api/admin-security/verify", {
        method: "POST",
        credentials: "include",
        headers: {
          Authorization: `Bearer ${token}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          purpose: "login",
          totpCode,
          emailCode,
          challengeId,
        }),
      });
      const data = (await resp.json()) as {
        ok: boolean;
        error?: string;
        canResetWithEmailOtp?: boolean;
      };
      if (!resp.ok || !data.ok) {
        setGateError(data.error || "Verification failed.");
        setCanResetTotp(Boolean(data.canResetWithEmailOtp));
        return;
      }
      setCanResetTotp(false);
      setTotpCode("");
      setEmailCode("");
      setChallengeId("");
      toast.success("Verified! This device & IP are trusted for the next 3 days.");
      await refresh();
    } catch {
      setGateError("Network error during verification.");
    } finally {
      setGateBusy(false);
    }
  };

  const resetStaleTotp = async () => {
    if (emailCode.length !== 6 || !challengeId) {
      setGateError("Send Email OTP and enter the 6-digit code from your inbox first.");
      return;
    }
    setGateBusy(true);
    setGateError(null);
    try {
      const token = await getBearer();
      if (!token) return;
      const resp = await fetch("/api/admin-security/verify", {
        method: "POST",
        credentials: "include",
        headers: {
          Authorization: `Bearer ${token}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          purpose: "login",
          emailCode,
          challengeId,
          resetStaleTotp: true,
        }),
      });
      const data = (await resp.json()) as { ok: boolean; error?: string };
      if (!resp.ok || !data.ok) {
        setGateError(data.error || "Could not reset Authenticator.");
        return;
      }
      setCanResetTotp(false);
      setTotpCode("");
      setEmailCode("");
      setChallengeId("");
      setEnrollQr(null);
      setEnrollKey(null);
      toast.success("Old Authenticator cleared! Scan the new QR code to re-enroll.");
      await refresh();
    } catch {
      setGateError("Network error while resetting Authenticator.");
    } finally {
      setGateBusy(false);
    }
  };

  const enrollPasskeyNow = async () => {
    setPasskeyBusy(true);
    setGateError(null);
    try {
      const res = await registerAdminPasskey({
        deviceLabel: state.currentDevice?.deviceLabel || "Admin Device",
      });
      if (!res.ok) {
        setGateError(res.error);
        return;
      }
      toast.success("Passkey saved! This device is now trusted for 30 days.");
      await refresh();
    } finally {
      setPasskeyBusy(false);
    }
  };

  const approveLoginWithPasskey = async () => {
    setPasskeyBusy(true);
    setGateError(null);
    try {
      const res = await verifyAdminPasskey({ purpose: "login" });
      if (!res.ok) {
        setGateError(res.error);
        return;
      }
      toast.success("Passkey verified! This device is trusted for 30 days.");
      await refresh();
    } finally {
      setPasskeyBusy(false);
    }
  };

  const approveStepUpWithPasskey = async () => {
    if (!pendingStepUp) return;
    setPasskeyBusy(true);
    setModalError(null);
    try {
      const res = await verifyAdminPasskey({
        purpose: "step_up",
        stepUpAction: pendingStepUp.action,
      });
      if (!res.ok || !res.stepUpToken) {
        setModalError(res.ok ? "Missing step-up token." : res.error);
        return;
      }
      const ttl = (res.expiresInSeconds ?? 300) * 1000;
      stepUpCacheRef.current.set(pendingStepUp.action, {
        token: res.stepUpToken,
        expiresAt: Date.now() + ttl,
      });
      toast.success("Approved with Passkey (valid for 5 minutes).");
      closeStepUpModal(res.stepUpToken);
    } finally {
      setPasskeyBusy(false);
    }
  };

  const contextValue = useMemo<AdminSecurityContextValue>(
    () => ({ state, refresh, requestStepUp }),
    [refresh, requestStepUp, state],
  );

  // Render loading
  if (state.loading) {
    return (
      <div className="grid min-h-[60vh] place-items-center">
        <div className="flex flex-col items-center gap-3 text-espresso/65">
          <Loader2 className="size-6 animate-spin text-cocoa" />
          <p className="text-xs font-medium">Checking admin security & device trust…</p>
        </div>
      </div>
    );
  }

  // Gate 1: Enrollment Wizard (when DB migration ran, but 2FA not yet activated)
  if (state.dbReady && !state.enrolled) {
    return (
      <AdminSecurityContext.Provider value={contextValue}>
        <div className="mx-auto max-w-xl py-8">
          <div className="rounded-2xl border border-espresso/12 bg-white/80 p-6 shadow-sm backdrop-blur-xl sm:p-8">
            <div className="flex items-center gap-3">
              <div className="grid size-11 place-items-center rounded-xl bg-espresso text-white">
                <ShieldCheck className="size-5" />
              </div>
              <div>
                <h1 className="font-display text-xl font-bold text-espresso">
                  Activate Mandatory Dual-2FA
                </h1>
                <p className="text-xs text-espresso/60">
                  Google Authenticator + Email OTP required for admin access, new devices/IPs, every 3 days, and critical changes.
                </p>
              </div>
            </div>

            {!enrollQr ? (
              <div className="mt-6 space-y-4">
                <ul className="space-y-2 rounded-xl border border-espresso/10 bg-cream/40 p-4 text-xs text-espresso/80">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
                    Both <strong>Google Authenticator</strong> AND <strong>Email OTP</strong> required together
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
                    Automatic challenge on every <strong>new device or new IP address</strong>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
                    Mandatory re-signin every <strong>3 days (72 hours)</strong>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
                    Step-up verification before changing Pixels, Backups, Roles, or Site Settings
                  </li>
                </ul>

                {!state.env.secretConfigured && (
                  <p className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
                    Tip: Add <code className="font-mono">ADMIN_SECURITY_SECRET</code> (or{" "}
                    <code className="font-mono">BACKUP_ENCRYPTION_KEY</code>) in server environment variables so your Authenticator key persists across server restarts.
                  </p>
                )}

                {gateError && (
                  <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                    {gateError}
                  </p>
                )}

                <div className="flex flex-col gap-2">
                  {state.passkeysReady && isPasskeySupported() && (
                    <button
                      type="button"
                      onClick={() => void enrollPasskeyNow()}
                      disabled={passkeyBusy || enrollBusy}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50"
                    >
                      {passkeyBusy ? <Loader2 className="size-4 animate-spin" /> : <Fingerprint className="size-4" />}
                      Recommended: Setup Passkey (Fingerprint / Face ID / Lock)
                    </button>
                  )}
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void startEnrollment()}
                      disabled={enrollBusy || passkeyBusy}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-espresso px-4 py-2.5 text-xs font-semibold text-white hover:bg-cocoa disabled:opacity-50"
                    >
                      {enrollBusy ? <Loader2 className="size-4 animate-spin" /> : <KeyRound className="size-4" />}
                      Setup Google Authenticator
                    </button>
                    <button
                      type="button"
                      onClick={onSignOut}
                      className="rounded-xl border border-espresso/15 bg-white px-4 py-2.5 text-xs font-semibold text-espresso hover:bg-cream"
                    >
                      Sign out
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <form onSubmit={(e) => void confirmEnrollment(e)} className="mt-6 space-y-5">
                <div className="flex flex-col items-center gap-3 rounded-xl border border-espresso/10 bg-white p-4">
                  <img
                    src={enrollQr}
                    alt="Scan this QR code in Google Authenticator"
                    className="size-48 rounded-lg border border-espresso/10"
                  />
                  <p className="text-center text-xs text-espresso/65">
                    Scan with <strong>Google Authenticator</strong>, Authy, or 1Password.
                  </p>
                  {enrollKey && (
                    <div className="w-full rounded-lg bg-cream/60 px-3 py-2 text-center">
                      <span className="block text-[10px] font-semibold uppercase tracking-wider text-espresso/50">
                        Manual setup key
                      </span>
                      <code className="break-all font-mono text-xs font-semibold text-espresso">
                        {enrollKey}
                      </code>
                    </div>
                  )}
                </div>

                <DualFactorInputs
                  purpose="enroll"
                  totpCode={totpCode}
                  onTotpChange={setTotpCode}
                  emailCode={emailCode}
                  onEmailCodeChange={setEmailCode}
                  challengeId={challengeId}
                  onChallengeId={setChallengeId}
                  emailOtpReady={state.env.emailOtpReady}
                  targetEmail={state.email}
                />

                {gateError && (
                  <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                    {gateError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={gateBusy || totpCode.length !== 6 || emailCode.length !== 6}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-espresso px-4 py-2.5 text-xs font-semibold text-white hover:bg-cocoa disabled:opacity-50"
                >
                  {gateBusy ? <Loader2 className="size-4 animate-spin" /> : <ShieldCheck className="size-4" />}
                  Verify Both Codes & Activate Dual-2FA
                </button>
              </form>
            )}
          </div>
        </div>
      </AdminSecurityContext.Provider>
    );
  }

  // Gate 2: Passkey or Dual-2FA Verification (new device / 30-day expired / revoked)
  if (state.dbReady && state.enrolled && !state.trusted) {
    const hasPasskey = state.passkeyCount > 0 && isPasskeySupported();
    const showDualInputs = !hasPasskey || !state.passkeysReady || showOtpFallback || canResetTotp;
    const reasonLabel =
      state.reason === "expired_30d"
        ? "Your 30-day trusted session has expired. Approve to continue."
        : state.reason === "revoked"
          ? "This device was revoked from Security Settings. Verify again to restore access."
          : hasPasskey
            ? "New browser detected. Tap below to approve instantly with your phone lock / fingerprint / Face ID."
            : "New browser detected. Verify once and this device stays trusted for 30 days (even if your IP changes).";

    return (
      <AdminSecurityContext.Provider value={contextValue}>
        <div className="mx-auto max-w-md py-10">
          <div className="rounded-2xl border border-espresso/12 bg-white/80 p-6 shadow-sm backdrop-blur-xl sm:p-8">
            <div className="flex items-center gap-3">
              <div className="grid size-11 place-items-center rounded-xl bg-espresso text-white">
                {hasPasskey ? <Fingerprint className="size-5" /> : <ShieldAlert className="size-5" />}
              </div>
              <div>
                <h1 className="font-display text-xl font-bold text-espresso">
                  {hasPasskey ? "Approve with Passkey" : "Admin Verification Required"}
                </h1>
                <p className="text-xs text-espresso/60">{state.email}</p>
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-amber-300/70 bg-amber-50/80 p-3 text-xs text-amber-950">
              <p className="font-semibold">{reasonLabel}</p>
              {state.currentDevice && (
                <p className="mt-1 text-[11px] text-amber-900/80">
                  {state.currentDevice.deviceLabel} · IP {state.currentDevice.ipPreview}
                </p>
              )}
            </div>

            {hasPasskey && (
              <div className="mt-5 space-y-2.5">
                <button
                  type="button"
                  onClick={() => void approveLoginWithPasskey()}
                  disabled={passkeyBusy || gateBusy}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50"
                >
                  {passkeyBusy ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Fingerprint className="size-5" />
                  )}
                  Unlock with Fingerprint / Face ID / Lock
                </button>
                {state.totpEnrolled && (
                  <button
                    type="button"
                    onClick={() => setShowOtpFallback((v) => !v)}
                    className="w-full text-center text-[11px] font-semibold text-espresso/65 hover:text-espresso hover:underline"
                  >
                    {showOtpFallback ? "Hide Authenticator + Email OTP" : "Use Authenticator + Email OTP instead"}
                  </button>
                )}
              </div>
            )}

            {showDualInputs && (
              <form onSubmit={(e) => void verifyLoginChallenge(e)} className="mt-5 space-y-5">
                <DualFactorInputs
                  purpose="login"
                  totpCode={totpCode}
                  onTotpChange={setTotpCode}
                  emailCode={emailCode}
                  onEmailCodeChange={setEmailCode}
                  challengeId={challengeId}
                  onChallengeId={setChallengeId}
                  emailOtpReady={state.env.emailOtpReady}
                  targetEmail={state.email}
                />

                {gateError && (
                  <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                    {gateError}
                  </p>
                )}

                {canResetTotp && (
                  <div className="space-y-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950">
                    <p className="leading-relaxed">
                      Your Authenticator was enrolled before the current{" "}
                      <code className="font-mono">ADMIN_SECURITY_SECRET</code> was set. Use your valid{" "}
                      <strong>Email OTP</strong> code above to reset it and scan a fresh QR code or add a Passkey.
                    </p>
                    <button
                      type="button"
                      onClick={() => void resetStaleTotp()}
                      disabled={gateBusy || emailCode.length !== 6 || !challengeId}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-amber-600 px-3 py-2 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
                    >
                      {gateBusy ? <Loader2 className="size-3.5 animate-spin" /> : <KeyRound className="size-3.5" />}
                      Reset Authenticator with Email OTP
                    </button>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={gateBusy || totpCode.length !== 6 || emailCode.length !== 6}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-espresso px-4 py-2.5 text-xs font-semibold text-white hover:bg-cocoa disabled:opacity-50"
                >
                  {gateBusy ? <Loader2 className="size-4 animate-spin" /> : <ShieldCheck className="size-4" />}
                  Verify & Trust Device for 30 Days
                </button>
              </form>
            )}

            {!showDualInputs && gateError && (
              <p className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                {gateError}
              </p>
            )}

            <div className="mt-5 flex items-center justify-between border-t border-espresso/10 pt-3 text-[11px] text-espresso/60">
              <span className="inline-flex items-center gap-1">
                <Clock className="size-3" /> Trusted 30 days · Dynamic IP safe
              </span>
              <button
                type="button"
                onClick={onSignOut}
                className="font-semibold text-espresso hover:underline"
              >
                Sign out
              </button>
            </div>
          </div>
        </div>
      </AdminSecurityContext.Provider>
    );
  }

  return (
    <AdminSecurityContext.Provider value={contextValue}>
      {!state.dbReady && (
        <div className="mb-4 rounded-xl border border-amber-400/40 bg-amber-50/85 p-3.5 text-xs text-amber-950 backdrop-blur-md">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0 flex-1">
              <TriangleAlert className="mt-0.5 size-4 shrink-0 text-amber-600" />
              <div className="leading-relaxed">
                {state.dbIssue === "migration_pending" ? (
                  <p>
                    Security tables are not visible in Supabase schema cache yet. Run{" "}
                    <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono">supabase/aymo.sql</code>{" "}
                    once in Supabase SQL Editor (it also runs <code className="font-mono">NOTIFY pgrst, &apos;reload schema&apos;</code>).
                    {state.dbError ? <span className="block mt-1 opacity-80">Details: {state.dbError}</span> : null}
                  </p>
                ) : state.dbIssue === "db_unconfigured" || !state.env.supabaseReady ? (
                  <p>
                    <strong>Your SQL tables are NOT the problem.</strong> Server environment variables{" "}
                    <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono">SUPABASE_URL</code> and{" "}
                    <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono">SUPABASE_SECRET_KEY</code>{" "}
                    (or legacy <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono">SUPABASE_SERVICE_ROLE_KEY</code>){" "}
                    are missing or rejected on the server. Add them in your hosting environment (Vercel/server) to activate Dual-2FA.
                    {state.dbError ? <span className="block mt-1 opacity-80">Details: {state.dbError}</span> : null}
                  </p>
                ) : (
                  <p>
                    <strong>Admin Dual-2FA could not connect to the database.</strong>{" "}
                    {state.dbError || "Check your server Supabase URL, service role key, and admin login session."}
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => void refresh()}
              className="shrink-0 rounded-lg border border-amber-400/60 bg-white px-3 py-1.5 text-[11px] font-semibold text-amber-950 hover:bg-amber-100"
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {children}

      {/* Step-Up Modal for Critical Admin Actions */}
      {pendingStepUp && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-espresso/45 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-espresso/15 bg-white/95 p-6 shadow-2xl backdrop-blur-xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="grid size-10 place-items-center rounded-xl bg-espresso text-white">
                  <ShieldAlert className="size-5" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold text-espresso">
                    {pendingStepUp.title}
                  </h2>
                  <p className="text-xs text-espresso/60">Critical Action Verification</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => closeStepUpModal(null)}
                aria-label="Cancel verification"
                className="grid size-8 place-items-center rounded-lg border border-espresso/12 text-espresso/70 hover:bg-cream"
              >
                <X className="size-4" />
              </button>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-espresso/75">
              {pendingStepUp.description}
            </p>

            {state.passkeyCount > 0 && isPasskeySupported() && (
              <div className="mt-4">
                <button
                  type="button"
                  onClick={() => void approveStepUpWithPasskey()}
                  disabled={passkeyBusy || modalBusy}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  {passkeyBusy ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Fingerprint className="size-4" />
                  )}
                  Approve with Passkey (Fingerprint / Face ID / Lock)
                </button>
                <div className="mt-3 flex items-center gap-2 text-[10px] uppercase tracking-wider text-espresso/40">
                  <span className="h-px flex-1 bg-espresso/10" />
                  <span>or use 6-digit codes</span>
                  <span className="h-px flex-1 bg-espresso/10" />
                </div>
              </div>
            )}

            <form onSubmit={(e) => void submitStepUp(e)} className="mt-4 space-y-5">
              <DualFactorInputs
                purpose="step_up"
                totpCode={modalTotp}
                onTotpChange={setModalTotp}
                emailCode={modalEmail}
                onEmailCodeChange={setModalEmail}
                challengeId={modalChallengeId}
                onChallengeId={setModalChallengeId}
                emailOtpReady={state.env.emailOtpReady}
                targetEmail={state.email}
              />

              {modalError && (
                <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                  {modalError}
                </p>
              )}

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => closeStepUpModal(null)}
                  className="flex-1 rounded-xl border border-espresso/15 bg-white px-4 py-2.5 text-xs font-semibold text-espresso hover:bg-cream"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={modalBusy || passkeyBusy || modalTotp.length !== 6 || modalEmail.length !== 6}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-espresso px-4 py-2.5 text-xs font-semibold text-white hover:bg-cocoa disabled:opacity-50"
                >
                  {modalBusy ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <ShieldCheck className="size-4" />
                  )}
                  Verify & Proceed
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminSecurityContext.Provider>
  );
}
