import {
  browserSupportsWebAuthn,
  startAuthentication,
  startRegistration,
} from "@simplewebauthn/browser";
import type {
  PublicKeyCredentialCreationOptionsJSON,
  PublicKeyCredentialRequestOptionsJSON,
} from "@simplewebauthn/browser";
import { adminAuthedFetch } from "@/lib/admin-auth-fetch";

export function isPasskeySupported(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return browserSupportsWebAuthn();
  } catch {
    return false;
  }
}

export async function registerAdminPasskey(params: {
  deviceLabel?: string;
  stepUpToken?: string | null;
}): Promise<{ ok: true; deviceLabel: string } | { ok: false; error: string }> {
  if (!isPasskeySupported()) {
    return {
      ok: false,
      error: "This browser or device does not support Passkeys (Fingerprint / Face ID / Screen Lock).",
    };
  }

  const headers: Record<string, string> = { "content-type": "application/json" };
  if (params.stepUpToken) headers["x-admin-stepup"] = params.stepUpToken;

  const optResp = await adminAuthedFetch("/api/admin-security/passkeys", {
    method: "POST",
    credentials: "include",
    headers,
    body: JSON.stringify({ action: "register_options" }),
  });
  const optData = (await optResp.json().catch(() => ({}))) as {
    ok?: boolean;
    challengeId?: string;
    options?: PublicKeyCredentialCreationOptionsJSON;
    error?: string;
  };
  if (!optResp.ok || !optData.ok || !optData.options || !optData.challengeId) {
    return { ok: false, error: optData.error || "Could not start passkey setup." };
  }

  let attResp;
  try {
    attResp = await startRegistration({ optionsJSON: optData.options });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Passkey prompt cancelled.";
    return { ok: false, error: /cancel|abort|notallowed/i.test(msg) ? "Passkey setup cancelled." : msg };
  }

  const verifyResp = await adminAuthedFetch("/api/admin-security/passkeys", {
    method: "POST",
    credentials: "include",
    headers,
    body: JSON.stringify({
      action: "register_verify",
      challengeId: optData.challengeId,
      deviceLabel: params.deviceLabel || "",
      response: attResp,
    }),
  });
  const verifyData = (await verifyResp.json().catch(() => ({}))) as {
    ok?: boolean;
    passkey?: { device_label?: string };
    error?: string;
  };
  if (!verifyResp.ok || !verifyData.ok) {
    return { ok: false, error: verifyData.error || "Passkey verification failed." };
  }

  return { ok: true, deviceLabel: verifyData.passkey?.device_label || "Passkey Device" };
}

export async function verifyAdminPasskey(params: {
  purpose: "login" | "step_up";
  stepUpAction?: string;
}): Promise<
  | { ok: true; stepUpToken?: string; expiresInSeconds?: number }
  | { ok: false; error: string }
> {
  if (!isPasskeySupported()) {
    return {
      ok: false,
      error: "This browser does not support Passkeys. Use Authenticator + Email OTP instead.",
    };
  }

  const optResp = await adminAuthedFetch("/api/admin-security/passkeys", {
    method: "POST",
    credentials: "include",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ action: "auth_options", purpose: params.purpose }),
  });
  const optData = (await optResp.json().catch(() => ({}))) as {
    ok?: boolean;
    challengeId?: string;
    options?: PublicKeyCredentialRequestOptionsJSON;
    error?: string;
  };
  if (!optResp.ok || !optData.ok || !optData.options || !optData.challengeId) {
    return { ok: false, error: optData.error || "Could not start passkey check." };
  }

  let assertion;
  try {
    assertion = await startAuthentication({ optionsJSON: optData.options });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Passkey check cancelled.";
    return { ok: false, error: /cancel|abort|notallowed/i.test(msg) ? "Passkey check cancelled." : msg };
  }

  const verifyResp = await adminAuthedFetch("/api/admin-security/passkeys", {
    method: "POST",
    credentials: "include",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      action: "auth_verify",
      purpose: params.purpose,
      stepUpAction: params.stepUpAction,
      challengeId: optData.challengeId,
      response: assertion,
    }),
  });
  const verifyData = (await verifyResp.json().catch(() => ({}))) as {
    ok?: boolean;
    stepUpToken?: string;
    expiresInSeconds?: number;
    error?: string;
  };
  if (!verifyResp.ok || !verifyData.ok) {
    return { ok: false, error: verifyData.error || "Passkey verification failed." };
  }

  return {
    ok: true,
    ...(verifyData.stepUpToken ? { stepUpToken: verifyData.stepUpToken } : {}),
    ...(verifyData.expiresInSeconds ? { expiresInSeconds: verifyData.expiresInSeconds } : {}),
  };
}
