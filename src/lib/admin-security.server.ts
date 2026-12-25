import { randomBytes } from "node:crypto";
import {
  getSupabaseServerConfigIssue,
  isSupabaseServerReady,
} from "../integrations/supabase/server-env.ts";
import { decryptSecret } from "./backup-crypto.server";
import {
  ADMIN_TRUST_DURATION_MS,
  EMAIL_OTP_MAX_ATTEMPTS,
  EMAIL_OTP_TTL_MS,
  generateEmailOtpCode,
  getSecuritySecret,
  hasPersistentSecuritySecret,
  hashEmailOtp,
  hashSecurityValue,
  maskIpAddress,
  summarizeUserAgent,
  verifyEmailOtpHash,
  verifyStepUpToken,
  verifyTotpCode,
} from "./admin-security-crypto.server";

export const DEVICE_COOKIE_NAME = "aymo_admin_did";
export const STEP_UP_HEADER = "x-admin-stepup";
export const OTP_RESEND_COOLDOWN_MS = 45_000;
export const OTP_MAX_PER_HOUR = 8;

export function parseCookieValue(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (key === name) {
      return decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return null;
}

export function extractClientIp(request: Request): string {
  const cf = request.headers.get("cf-connecting-ip")?.trim();
  if (cf) return cf;
  const xff = request.headers.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "127.0.0.1";
}

export function resolveDeviceIdentity(request: Request): {
  deviceId: string;
  isNewCookie: boolean;
  ip: string;
  ipHash: string;
  ipPreview: string;
  deviceHash: string;
  deviceLabel: string;
  userAgentShort: string;
} {
  const secret = getSecuritySecret();
  const existing = parseCookieValue(request.headers.get("cookie"), DEVICE_COOKIE_NAME);
  const validExisting = existing && /^[A-Za-z0-9_-]{24,80}$/.test(existing) ? existing : null;
  const deviceId = validExisting ?? randomBytes(24).toString("base64url");
  const ip = extractClientIp(request);
  const ua = request.headers.get("user-agent") || "";
  const deviceLabel = summarizeUserAgent(ua);
  return {
    deviceId,
    isNewCookie: !validExisting,
    ip,
    ipHash: hashSecurityValue(`ip:${ip}`, secret),
    ipPreview: maskIpAddress(ip),
    deviceHash: hashSecurityValue(`dev:${deviceId}`, secret),
    deviceLabel,
    userAgentShort: ua.slice(0, 140),
  };
}

export function buildDeviceCookieHeader(deviceId: string): string {
  // 180-day device identifier cookie; trust itself expires strictly every 3 days server-side.
  const maxAge = 180 * 24 * 60 * 60;
  return `${DEVICE_COOKIE_NAME}=${encodeURIComponent(deviceId)}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=None; Partitioned`;
}

export function getSecurityEnvStatus() {
  return {
    supabaseReady: isSupabaseServerReady() && !getSupabaseServerConfigIssue(),
    emailOtpReady: Boolean(process.env["RESEND_API_KEY"]?.trim()),
    secretConfigured: hasPersistentSecuritySecret(),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function getAdminDb(): Promise<any> {
  const { supabaseAdmin } = await import("@/integrations/supabase/legacy-client.server");
  return supabaseAdmin;
}

export async function logSecurityEvent(params: {
  userId: string;
  eventType: string;
  status: "success" | "failed" | "blocked" | "info";
  ipPreview: string;
  deviceLabel: string;
  detail?: string;
}): Promise<void> {
  try {
    const db = await getAdminDb();
    await db.from("admin_security_logs").insert({
      user_id: params.userId,
      event_type: params.eventType,
      status: params.status,
      ip_preview: params.ipPreview,
      device_label: params.deviceLabel,
      detail: params.detail ?? null,
    });
  } catch {
    // Do not break auth flow if audit log insert fails.
  }
}

export async function sendAdminOtpEmail(params: {
  to: string;
  code: string;
  purpose: "login" | "enroll" | "step_up";
  ipPreview: string;
  deviceLabel: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const { getIntegrationValue } = await import("./integrations.server");
  const apiKey = await getIntegrationValue("RESEND_API_KEY");
  if (!apiKey) {
    return {
      ok: false,
      error: "Email OTP service is not configured yet. Add RESEND_API_KEY in /admin/integrations or server environment variables.",
    };
  }
  const from = (await getIntegrationValue("EMAIL_FROM")) || "AYMO Security <no-reply@aymo.digital>";
  const actionLabel =
    params.purpose === "enroll"
      ? "Activate Admin 2FA"
      : params.purpose === "step_up"
        ? "Approve Critical Admin Action"
        : "Admin Sign-In Verification";

  const resp = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [params.to],
      subject: `${params.code} — ${actionLabel} (AYMO DIGITAL)`,
      text: [
        `AYMO DIGITAL Admin Security`,
        ``,
        `Your one-time verification code for ${actionLabel} is:`,
        ``,
        `    ${params.code}`,
        ``,
        `This code expires in 10 minutes and can only be used once.`,
        `Device: ${params.deviceLabel}`,
        `IP: ${params.ipPreview}`,
        ``,
        `If you did not request this code, change your admin password immediately.`,
      ].join("\n"),
      html: `
        <div style="font-family:system-ui,-apple-system,sans-serif;max-width:480px;margin:0 auto;padding:24px;border:1px solid #e5e0d8;border-radius:16px;background:#faf8f5;color:#261a14;">
          <h2 style="margin:0 0 8px;font-size:18px;">AYMO DIGITAL — ${actionLabel}</h2>
          <p style="margin:0 0 18px;font-size:13px;color:#5c4a3f;">Enter this 6-digit code alongside your Google Authenticator code to continue.</p>
          <div style="font-size:32px;font-weight:700;letter-spacing:8px;padding:16px;text-align:center;background:#ffffff;border:1px solid #ddd4c7;border-radius:12px;">${params.code}</div>
          <p style="margin:18px 0 4px;font-size:12px;color:#5c4a3f;">Expires in <strong>10 minutes</strong> (single use).</p>
          <p style="margin:0;font-size:12px;color:#7a675b;">Device: ${params.deviceLabel} · IP: ${params.ipPreview}</p>
        </div>
      `,
    }),
  });

  if (!resp.ok) {
    const errBody = (await resp.json().catch(() => ({}))) as { message?: string };
    return {
      ok: false,
      error: errBody.message || `Email OTP delivery failed (HTTP ${resp.status}).`,
    };
  }
  return { ok: true };
}

export async function issueEmailOtpChallenge(params: {
  userId: string;
  email: string;
  purpose: "login" | "enroll" | "step_up";
  ipHash: string;
  ipPreview: string;
  deviceLabel: string;
}): Promise<{ ok: true; challengeId: string; expiresInSeconds: number } | { ok: false; status: number; error: string }> {
  const db = await getAdminDb();
  const oneHourAgo = new Date(Date.now() - 3_600_000).toISOString();
  const { data: recent } = await db
    .from("admin_otp_challenges")
    .select("created_at")
    .eq("user_id", params.userId)
    .gte("created_at", oneHourAgo)
    .order("created_at", { ascending: false });

  const recentRows = Array.isArray(recent) ? recent : [];
  if (recentRows.length >= OTP_MAX_PER_HOUR) {
    return {
      ok: false,
      status: 429,
      error: "Too many OTP requests in the last hour. Please wait before trying again.",
    };
  }
  if (recentRows[0]?.created_at) {
    const elapsed = Date.now() - new Date(String(recentRows[0].created_at)).getTime();
    if (elapsed < OTP_RESEND_COOLDOWN_MS) {
      const waitSec = Math.ceil((OTP_RESEND_COOLDOWN_MS - elapsed) / 1000);
      return {
        ok: false,
        status: 429,
        error: `Please wait ${waitSec}s before requesting a new Email OTP.`,
      };
    }
  }

  const code = generateEmailOtpCode();
  const secret = getSecuritySecret();
  const challengeId = randomBytes(16).toString("hex");
  const uuidId = crypto.randomUUID();
  const codeHash = hashEmailOtp(code, `${params.userId}:${params.purpose}:${uuidId}`, secret);
  const expiresAt = new Date(Date.now() + EMAIL_OTP_TTL_MS).toISOString();

  const { error: insertErr } = await db.from("admin_otp_challenges").insert({
    id: uuidId,
    user_id: params.userId,
    purpose: params.purpose,
    code_hash: codeHash,
    ip_hash: params.ipHash,
    expires_at: expiresAt,
  });
  if (insertErr) {
    return { ok: false, status: 500, error: "Could not create OTP challenge." };
  }

  const sent = await sendAdminOtpEmail({
    to: params.email,
    code,
    purpose: params.purpose,
    ipPreview: params.ipPreview,
    deviceLabel: params.deviceLabel,
  });

  if (!sent.ok) {
    await db.from("admin_otp_challenges").delete().eq("id", uuidId);
    return { ok: false, status: 503, error: sent.error };
  }

  await logSecurityEvent({
    userId: params.userId,
    eventType: `otp_sent:${params.purpose}`,
    status: "info",
    ipPreview: params.ipPreview,
    deviceLabel: params.deviceLabel,
    detail: `challenge:${challengeId.slice(0, 6)}`,
  });

  return { ok: true, challengeId: uuidId, expiresInSeconds: Math.floor(EMAIL_OTP_TTL_MS / 1000) };
}

export async function consumeEmailOtpChallenge(params: {
  userId: string;
  purpose: "login" | "enroll" | "step_up";
  challengeId: string;
  emailCode: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!params.challengeId) {
    return { ok: false, error: "Request an Email OTP code first." };
  }
  const db = await getAdminDb();
  const { data: row, error } = await db
    .from("admin_otp_challenges")
    .select("*")
    .eq("id", params.challengeId)
    .eq("user_id", params.userId)
    .eq("purpose", params.purpose)
    .maybeSingle();

  if (error || !row) {
    return { ok: false, error: "Email OTP challenge not found. Request a new code." };
  }
  if (row.consumed_at) {
    return { ok: false, error: "This Email OTP has already been used. Request a new code." };
  }
  if (new Date(String(row.expires_at)).getTime() < Date.now()) {
    return { ok: false, error: "This Email OTP has expired. Request a new code." };
  }
  if (Number(row.attempts ?? 0) >= EMAIL_OTP_MAX_ATTEMPTS) {
    return { ok: false, error: "Too many wrong OTP attempts. Request a new Email OTP." };
  }

  const secret = getSecuritySecret();
  const salt = `${params.userId}:${params.purpose}:${params.challengeId}`;
  const valid = verifyEmailOtpHash(params.emailCode, salt, String(row.code_hash), secret);
  if (!valid) {
    await db
      .from("admin_otp_challenges")
      .update({ attempts: Number(row.attempts ?? 0) + 1 })
      .eq("id", params.challengeId);
    return { ok: false, error: "Incorrect Email OTP code." };
  }

  await db
    .from("admin_otp_challenges")
    .update({ consumed_at: new Date().toISOString() })
    .eq("id", params.challengeId);
  return { ok: true };
}

export async function verifyDualFactorForUser(params: {
  userId: string;
  purpose: "login" | "enroll" | "step_up";
  totpCode: string;
  emailCode: string;
  challengeId: string;
  usePendingSecret?: boolean;
}): Promise<
  | { ok: true; matchedStep: number; secretBase32: string }
  | { ok: false; status: number; error: string; decryptError?: boolean }
> {
  const db = await getAdminDb();
  const { data: cfg, error } = await db
    .from("admin_security_config")
    .select("*")
    .eq("user_id", params.userId)
    .maybeSingle();

  if (error || !cfg) {
    return { ok: false, status: 400, error: "Admin 2FA setup has not been started yet." };
  }

  const encSecret = params.usePendingSecret ? cfg.pending_totp_secret_enc : cfg.totp_secret_enc;
  if (!encSecret || typeof encSecret !== "string") {
    return { ok: false, status: 400, error: "Google Authenticator is not enrolled yet." };
  }

  let secretBase32: string;
  try {
    secretBase32 = decryptSecret(encSecret, getSecuritySecret()).toString("utf8");
  } catch {
    return {
      ok: false,
      status: 500,
      decryptError: true,
      error:
        "Old Authenticator secret cannot be decrypted with the current ADMIN_SECURITY_SECRET. Verify your Email OTP to reset and re-scan Google Authenticator.",
    };
  }

  // Verify TOTP first (without consuming OTP if authenticator code is mistyped)
  const matchedStep = verifyTotpCode(secretBase32, params.totpCode, {
    lastUsedStep: params.usePendingSecret ? null : (cfg.last_totp_step as number | null | undefined) ?? null,
  });
  if (matchedStep === null) {
    return { ok: false, status: 401, error: "Invalid or already-used Google Authenticator code." };
  }

  // Verify single-use Email OTP
  const otpCheck = await consumeEmailOtpChallenge({
    userId: params.userId,
    purpose: params.purpose,
    challengeId: params.challengeId,
    emailCode: params.emailCode,
  });
  if (!otpCheck.ok) {
    return { ok: false, status: 401, error: otpCheck.error };
  }

  await db
    .from("admin_security_config")
    .update({ last_totp_step: matchedStep, updated_at: new Date().toISOString() })
    .eq("user_id", params.userId);

  return { ok: true, matchedStep, secretBase32 };
}

/**
 * Safely resets an unreadable TOTP secret ONLY when decryptSecret() actually fails
 * (e.g. ADMIN_SECURITY_SECRET changed or was missing during initial enrollment)
 * AND the admin proves real inbox ownership via a valid single-use Email OTP.
 */
export async function resetStaleTotpWithEmailOtp(params: {
  userId: string;
  emailCode: string;
  challengeId: string;
}): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  const db = await getAdminDb();
  const { data: cfg, error } = await db
    .from("admin_security_config")
    .select("user_id, totp_secret_enc")
    .eq("user_id", params.userId)
    .maybeSingle();

  if (error || !cfg || typeof cfg.totp_secret_enc !== "string") {
    return { ok: false, status: 400, error: "No enrolled Authenticator secret found to reset." };
  }

  let decryptFailed = false;
  try {
    decryptSecret(cfg.totp_secret_enc, getSecuritySecret());
  } catch {
    decryptFailed = true;
  }

  if (!decryptFailed) {
    return {
      ok: false,
      status: 403,
      error: "Current Authenticator secret is valid. Enter your Google Authenticator code to verify.",
    };
  }

  const otpCheck = await consumeEmailOtpChallenge({
    userId: params.userId,
    purpose: "login",
    challengeId: params.challengeId,
    emailCode: params.emailCode,
  });
  if (!otpCheck.ok) {
    return { ok: false, status: 401, error: otpCheck.error };
  }

  const { error: updateErr } = await db
    .from("admin_security_config")
    .update({
      totp_enabled: false,
      totp_secret_enc: null,
      pending_totp_secret_enc: null,
      last_totp_step: null,
      updated_at: new Date().toISOString(),
    })
    .eq("user_id", params.userId);

  if (updateErr) {
    return { ok: false, status: 500, error: updateErr.message || "Could not clear old Authenticator secret." };
  }

  return { ok: true };
}

export async function trustCurrentDevice(params: {
  userId: string;
  deviceHash: string;
  ipHash: string;
  ipPreview: string;
  deviceLabel: string;
  userAgentShort: string;
}): Promise<string> {
  const db = await getAdminDb();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + ADMIN_TRUST_DURATION_MS).toISOString();
  await db.from("admin_trusted_devices").upsert(
    {
      user_id: params.userId,
      device_hash: params.deviceHash,
      ip_hash: params.ipHash,
      ip_preview: params.ipPreview,
      device_label: params.deviceLabel,
      user_agent_short: params.userAgentShort,
      verified_at: now.toISOString(),
      last_seen_at: now.toISOString(),
      expires_at: expiresAt,
      revoked_at: null,
    },
    { onConflict: "user_id,device_hash,ip_hash" },
  );
  return expiresAt;
}

/**
 * Checks whether the current browser device cookie is actively trusted.
 * Matches by device_hash (not strict IP) so mobile / dynamic ISP IP changes
 * never force repeated 2FA prompts on the same trusted device.
 */
export async function findActiveTrustedDevice(params: {
  userId: string;
  deviceHash: string;
}): Promise<{ id: string; expiresAt: string; ipHash: string; revokedAt: string | null } | null> {
  const db = await getAdminDb();
  const { data } = await db
    .from("admin_trusted_devices")
    .select("id, ip_hash, expires_at, revoked_at, last_seen_at")
    .eq("user_id", params.userId)
    .eq("device_hash", params.deviceHash)
    .order("last_seen_at", { ascending: false })
    .limit(5);

  const rows = Array.isArray(data) ? data : [];
  const nowMs = Date.now();
  // Prefer any active non-revoked entry for this device cookie
  for (const r of rows) {
    if (!r.revoked_at && new Date(String(r.expires_at || "")).getTime() > nowMs) {
      return {
        id: String(r.id),
        expiresAt: String(r.expires_at),
        ipHash: String(r.ip_hash || ""),
        revokedAt: null,
      };
    }
  }
  const latest = rows[0];
  if (!latest) return null;
  return {
    id: String(latest.id),
    expiresAt: String(latest.expires_at || ""),
    ipHash: String(latest.ip_hash || ""),
    revokedAt: latest.revoked_at ? String(latest.revoked_at) : null,
  };
}

/**
 * Checks whether a critical server-side route request includes a valid 5-minute
 * dual-2FA step-up token. If the admin hasn't enabled 2FA yet (pre-enrollment),
 * returns ok so initial setup isn't deadlocked.
 */
export async function enforceStepUpIfEnrolled(
  request: Request,
  userId: string,
  action: string,
): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  try {
    const db = await getAdminDb();
    const [{ data: cfg, error }, { count: passkeyCount }] = await Promise.all([
      db
        .from("admin_security_config")
        .select("totp_enabled")
        .eq("user_id", userId)
        .maybeSingle(),
      db
        .from("admin_passkeys")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId)
        .then(
          (r: { count?: number | null }) => r,
          () => ({ count: 0 }),
        ),
    ]);
    if (error && !passkeyCount) {
      return { ok: true };
    }
    if (!cfg?.totp_enabled && !passkeyCount) {
      return { ok: true };
    }
    const token = request.headers.get(STEP_UP_HEADER);
    const { ipHash } = resolveDeviceIdentity(request);
    if (!verifyStepUpToken(token, { userId, action, ipHash }, getSecuritySecret())) {
      return {
        ok: false,
        status: 403,
        error: "Passkey or Dual-2FA step-up verification required before completing this critical action.",
      };
    }
    return { ok: true };
  } catch {
    return { ok: true };
  }
}
