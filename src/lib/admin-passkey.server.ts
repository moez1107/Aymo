import type {
  AuthenticatorTransport,
  AuthenticationResponseJSON,
  RegistrationResponseJSON,
} from "@simplewebauthn/server";
import { getAdminDb } from "./admin-security.server";

let webauthnModulePromise: Promise<typeof import("@simplewebauthn/server")> | undefined;

async function loadWebAuthnServer() {
  if (!webauthnModulePromise) {
    // Ensure reflect-metadata runs before @simplewebauthn/server triggers @peculiar/x509 + tsyringe.
    webauthnModulePromise = import("reflect-metadata").then(
      () => import("@simplewebauthn/server"),
    );
  }
  return webauthnModulePromise;
}

export interface StoredPasskeyRow {
  id: string;
  user_id: string;
  credential_id: string;
  public_key: string;
  counter: number;
  device_label: string;
  device_type: string;
  backed_up: boolean;
  transports: string[] | null;
  last_used_at: string | null;
  created_at: string;
}

export interface SafePasskeyInfo {
  id: string;
  device_label: string;
  device_type: string;
  backed_up: boolean;
  last_used_at: string | null;
  created_at: string;
}

const PASSKEY_CHALLENGE_TTL_MS = 5 * 60 * 1000;
const RP_NAME = "AYMO DIGITAL Admin";

/**
 * Resolves WebAuthn RP ID and expected origins from the incoming request safely
 * so passkeys work seamlessly on aymo.digital, www.aymo.digital, localhost, and
 * HTTPS preview hosts without hardcoding a single subdomain.
 */
export function resolveWebAuthnRp(request: Request): {
  rpID: string;
  expectedOrigins: string[];
} {
  const reqUrl = new URL(request.url);
  const rawHost =
    request.headers.get("x-forwarded-host")?.split(",")[0]?.trim() ||
    request.headers.get("host")?.trim() ||
    reqUrl.host;
  const hostname = rawHost.split(":")[0]?.toLowerCase() || reqUrl.hostname.toLowerCase();
  const proto =
    request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() ||
    reqUrl.protocol.replace(":", "") ||
    "https";

  const originHeader = request.headers.get("origin")?.trim();
  const computedOrigin = `${proto}://${rawHost}`;
  const expectedOrigins = new Set<string>([computedOrigin]);

  if (originHeader) {
    try {
      const o = new URL(originHeader);
      const oHost = o.hostname.toLowerCase();
      // Only allow origin matching same host or apex/www pair
      const apex = hostname.replace(/^www\./, "");
      if (oHost === hostname || oHost === apex || oHost === `www.${apex}`) {
        expectedOrigins.add(o.origin);
      }
    } catch {
      // ignore malformed origin header
    }
  }

  // Share passkeys cleanly across aymo.digital & www.aymo.digital
  let rpID = hostname;
  if (hostname === "aymo.digital" || hostname === "www.aymo.digital") {
    rpID = "aymo.digital";
    expectedOrigins.add("https://aymo.digital");
    expectedOrigins.add("https://www.aymo.digital");
  }

  return { rpID, expectedOrigins: Array.from(expectedOrigins) };
}

export function isPasskeyTableMissing(errMessage: string | null | undefined): boolean {
  if (!errMessage) return false;
  return /admin_passkeys|admin_passkey_challenges|does not exist|schema cache/i.test(errMessage);
}

export async function listUserPasskeys(userId: string): Promise<{
  ready: boolean;
  passkeys: SafePasskeyInfo[];
  raw: StoredPasskeyRow[];
}> {
  const db = await getAdminDb();
  const { data, error } = await db
    .from("admin_passkeys")
    .select(
      "id, user_id, credential_id, public_key, counter, device_label, device_type, backed_up, transports, last_used_at, created_at",
    )
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) {
    if (isPasskeyTableMissing(error.message)) {
      return { ready: false, passkeys: [], raw: [] };
    }
    throw new Error(error.message);
  }

  const raw = (Array.isArray(data) ? data : []) as StoredPasskeyRow[];
  const passkeys: SafePasskeyInfo[] = raw.map((row) => ({
    id: String(row.id),
    device_label: String(row.device_label || "Passkey Device"),
    device_type: String(row.device_type || "singleDevice"),
    backed_up: Boolean(row.backed_up),
    last_used_at: row.last_used_at ? String(row.last_used_at) : null,
    created_at: String(row.created_at || ""),
  }));

  return { ready: true, passkeys, raw };
}

async function createPasskeyChallenge(
  userId: string,
  purpose: "register" | "login" | "step_up",
  challenge: string,
): Promise<string> {
  const db = await getAdminDb();
  const id = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + PASSKEY_CHALLENGE_TTL_MS).toISOString();
  const { error } = await db.from("admin_passkey_challenges").insert({
    id,
    user_id: userId,
    purpose,
    challenge,
    expires_at: expiresAt,
  });
  if (error) throw new Error(error.message || "Could not create passkey challenge.");
  return id;
}

async function consumePasskeyChallenge(
  userId: string,
  purpose: "register" | "login" | "step_up",
  challengeId: string,
): Promise<{ ok: true; challenge: string } | { ok: false; error: string }> {
  const db = await getAdminDb();
  const { data: row, error } = await db
    .from("admin_passkey_challenges")
    .select("*")
    .eq("id", challengeId)
    .eq("user_id", userId)
    .eq("purpose", purpose)
    .maybeSingle();

  if (error || !row) {
    return { ok: false, error: "Passkey challenge expired or not found. Please try again." };
  }
  if (row.consumed_at) {
    return { ok: false, error: "This passkey challenge was already used. Please try again." };
  }
  if (new Date(String(row.expires_at)).getTime() < Date.now()) {
    return { ok: false, error: "Passkey challenge expired. Please try again." };
  }

  await db
    .from("admin_passkey_challenges")
    .update({ consumed_at: new Date().toISOString() })
    .eq("id", challengeId);

  return { ok: true, challenge: String(row.challenge) };
}

export async function startPasskeyRegistration(params: {
  request: Request;
  userId: string;
  email: string;
}) {
  const { rpID } = resolveWebAuthnRp(params.request);
  const { ready, raw } = await listUserPasskeys(params.userId);
  if (!ready) {
    throw new Error(
      "Passkey tables are not created in Supabase yet. Run supabase/admin-passkeys.sql in Supabase SQL Editor first.",
    );
  }

  const { generateRegistrationOptions } = await loadWebAuthnServer();
  const options = await generateRegistrationOptions({
    rpName: RP_NAME,
    rpID,
    userName: params.email || "admin@aymo.digital",
    userDisplayName: "AYMO DIGITAL Admin",
    userID: new TextEncoder().encode(params.userId),
    attestationType: "none",
    excludeCredentials: raw.map((pk) => ({
      id: pk.credential_id,
      ...(Array.isArray(pk.transports) && pk.transports.length > 0
        ? { transports: pk.transports as AuthenticatorTransport[] }
        : {}),
    })),
    authenticatorSelection: {
      // Allows phone fingerprint, Face ID, Android screen lock, Windows Hello PIN, or synced passkey
      residentKey: "preferred",
      userVerification: "required",
    },
  });

  const challengeId = await createPasskeyChallenge(params.userId, "register", options.challenge);
  return { options, challengeId };
}

export async function verifyAndSavePasskeyRegistration(params: {
  request: Request;
  userId: string;
  challengeId: string;
  response: RegistrationResponseJSON;
  deviceLabel: string;
}): Promise<{ ok: true; passkey: SafePasskeyInfo } | { ok: false; status: number; error: string }> {
  const challengeRes = await consumePasskeyChallenge(params.userId, "register", params.challengeId);
  if (!challengeRes.ok) {
    return { ok: false, status: 400, error: challengeRes.error };
  }

  const { rpID, expectedOrigins } = resolveWebAuthnRp(params.request);

  const { verifyRegistrationResponse } = await loadWebAuthnServer();
  let verification;
  try {
    verification = await verifyRegistrationResponse({
      response: params.response,
      expectedChallenge: challengeRes.challenge,
      expectedOrigin: expectedOrigins,
      expectedRPID: rpID,
      requireUserVerification: true,
    });
  } catch (err) {
    return {
      ok: false,
      status: 400,
      error: err instanceof Error ? err.message : "Passkey verification failed.",
    };
  }

  if (!verification.verified || !verification.registrationInfo) {
    return { ok: false, status: 400, error: "Could not verify passkey registration." };
  }

  const { credential, credentialDeviceType, credentialBackedUp } = verification.registrationInfo;
  const publicKeyB64 = Buffer.from(credential.publicKey).toString("base64url");
  const transports = Array.isArray(params.response.response.transports)
    ? params.response.response.transports
    : [];

  const db = await getAdminDb();
  const { data: inserted, error } = await db
    .from("admin_passkeys")
    .insert({
      user_id: params.userId,
      credential_id: credential.id,
      public_key: publicKeyB64,
      counter: credential.counter,
      device_label: params.deviceLabel.trim().slice(0, 80) || "Passkey Device",
      device_type: credentialDeviceType,
      backed_up: credentialBackedUp,
      transports,
      last_used_at: new Date().toISOString(),
    })
    .select("id, device_label, device_type, backed_up, last_used_at, created_at")
    .single();

  if (error || !inserted) {
    return { ok: false, status: 500, error: error?.message || "Could not save passkey." };
  }

  return {
    ok: true,
    passkey: {
      id: String(inserted.id),
      device_label: String(inserted.device_label),
      device_type: String(inserted.device_type),
      backed_up: Boolean(inserted.backed_up),
      last_used_at: inserted.last_used_at ? String(inserted.last_used_at) : null,
      created_at: String(inserted.created_at),
    },
  };
}

export async function startPasskeyAuthentication(params: {
  request: Request;
  userId: string;
  purpose: "login" | "step_up";
}) {
  const { rpID } = resolveWebAuthnRp(params.request);
  const { ready, raw } = await listUserPasskeys(params.userId);
  if (!ready) {
    throw new Error("Passkey tables are not created yet. Run supabase/admin-passkeys.sql.");
  }
  if (raw.length === 0) {
    throw new Error("No passkey registered yet. Add one from Security Settings.");
  }

  const { generateAuthenticationOptions } = await loadWebAuthnServer();
  const options = await generateAuthenticationOptions({
    rpID,
    userVerification: "required",
    allowCredentials: raw.map((pk) => ({
      id: pk.credential_id,
      ...(Array.isArray(pk.transports) && pk.transports.length > 0
        ? { transports: pk.transports as AuthenticatorTransport[] }
        : {}),
    })),
  });

  const challengeId = await createPasskeyChallenge(params.userId, params.purpose, options.challenge);
  return { options, challengeId };
}

export async function verifyPasskeyAuthentication(params: {
  request: Request;
  userId: string;
  purpose: "login" | "step_up";
  challengeId: string;
  response: AuthenticationResponseJSON;
}): Promise<{ ok: true; deviceLabel: string } | { ok: false; status: number; error: string }> {
  const challengeRes = await consumePasskeyChallenge(params.userId, params.purpose, params.challengeId);
  if (!challengeRes.ok) {
    return { ok: false, status: 400, error: challengeRes.error };
  }

  const { ready, raw } = await listUserPasskeys(params.userId);
  if (!ready) {
    return { ok: false, status: 503, error: "Passkey storage is not ready." };
  }

  const match = raw.find((pk) => pk.credential_id === params.response.id);
  if (!match) {
    return { ok: false, status: 401, error: "This passkey is not linked to your admin account." };
  }

  const { rpID, expectedOrigins } = resolveWebAuthnRp(params.request);

  const { verifyAuthenticationResponse } = await loadWebAuthnServer();
  let verification;
  try {
    verification = await verifyAuthenticationResponse({
      response: params.response,
      expectedChallenge: challengeRes.challenge,
      expectedOrigin: expectedOrigins,
      expectedRPID: rpID,
      requireUserVerification: true,
      credential: {
        id: match.credential_id,
        publicKey: new Uint8Array(Buffer.from(match.public_key, "base64url")),
        counter: Number(match.counter || 0),
        ...(Array.isArray(match.transports) && match.transports.length > 0
          ? { transports: match.transports as AuthenticatorTransport[] }
          : {}),
      },
    });
  } catch (err) {
    return {
      ok: false,
      status: 401,
      error: err instanceof Error ? err.message : "Passkey signature verification failed.",
    };
  }

  if (!verification.verified) {
    return { ok: false, status: 401, error: "Passkey verification was rejected." };
  }

  const db = await getAdminDb();
  await db
    .from("admin_passkeys")
    .update({
      counter: verification.authenticationInfo.newCounter,
      last_used_at: new Date().toISOString(),
    })
    .eq("id", match.id)
    .eq("user_id", params.userId);

  return { ok: true, deviceLabel: match.device_label };
}

export async function deleteUserPasskey(userId: string, passkeyId: string): Promise<boolean> {
  const db = await getAdminDb();
  const { error, count } = await db
    .from("admin_passkeys")
    .delete({ count: "exact" })
    .eq("id", passkeyId)
    .eq("user_id", userId);
  if (error) throw new Error(error.message);
  return (count ?? 0) > 0;
}
