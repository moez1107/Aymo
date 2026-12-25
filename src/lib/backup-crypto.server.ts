import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

const CIPHER_ALGO = "aes-256-gcm";
const IV_BYTES = 12;
const STATE_TTL_MS = 10 * 60 * 1000;

function deriveKey(rawSecret: string): Buffer {
  return createHash("sha256").update(rawSecret, "utf8").digest();
}

export function getBackupEncryptionKey(): string | null {
  const key = process.env["BACKUP_ENCRYPTION_KEY"]?.trim();
  return key && key.length >= 16 ? key : null;
}

/**
 * Encrypts a UTF-8 string or Buffer using AES-256-GCM.
 * Returns a versioned base64 payload: "v1.<iv>.<tag>.<ciphertext>".
 */
export function encryptSecret(plaintext: string | Buffer, secret: string): string {
  const key = deriveKey(secret);
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv(CIPHER_ALGO, key, iv);
  const input = Buffer.isBuffer(plaintext) ? plaintext : Buffer.from(plaintext, "utf8");
  const encrypted = Buffer.concat([cipher.update(input), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v1.${iv.toString("base64url")}.${tag.toString("base64url")}.${encrypted.toString("base64url")}`;
}

/** Decrypts a versioned AES-256-GCM payload created by encryptSecret(). */
export function decryptSecret(payload: string, secret: string): Buffer {
  const parts = payload.split(".");
  if (parts.length !== 4 || parts[0] !== "v1") {
    throw new Error("Invalid encrypted payload format");
  }
  const iv = Buffer.from(parts[1]!, "base64url");
  const tag = Buffer.from(parts[2]!, "base64url");
  const data = Buffer.from(parts[3]!, "base64url");
  const key = deriveKey(secret);
  const decipher = createDecipheriv(CIPHER_ALGO, key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]);
}

/** Timing-safe verification for nightly cron Bearer secrets. */
export function verifyCronSecretHeader(
  authHeader: string | null,
  expectedSecrets: Array<string | undefined>,
): boolean {
  const active = expectedSecrets.map((s) => s?.trim()).filter((s): s is string => Boolean(s));
  if (active.length === 0) return false;
  const match = /^Bearer\s+([^\s,]+)$/i.exec(authHeader ?? "");
  const token = match?.[1];
  if (!token) return false;
  const provided = createHash("sha256").update(token, "utf8").digest();
  for (const secret of active) {
    const expected = createHash("sha256").update(secret, "utf8").digest();
    if (timingSafeEqual(provided, expected)) return true;
  }
  return false;
}

export interface OAuthStatePayload {
  userId: string;
  redirectOrigin: string;
  nonce: string;
  iat: number;
}

/** Creates an HMAC-SHA256 signed OAuth CSRF state bound to the initiating admin user. */
export function signOAuthState(payload: Omit<OAuthStatePayload, "nonce" | "iat">, secret: string): string {
  const body: OAuthStatePayload = {
    userId: payload.userId,
    redirectOrigin: payload.redirectOrigin,
    nonce: randomBytes(16).toString("base64url"),
    iat: Date.now(),
  };
  const encoded = Buffer.from(JSON.stringify(body), "utf8").toString("base64url");
  const sig = createHmac("sha256", deriveKey(secret)).update(encoded, "utf8").digest("base64url");
  return `${encoded}.${sig}`;
}

/** Verifies HMAC signature and expiration (10 minutes) of an OAuth CSRF state token. */
export function verifyOAuthState(state: string, secret: string): OAuthStatePayload | null {
  const parts = state.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;
  const expectedSig = createHmac("sha256", deriveKey(secret)).update(encoded, "utf8").digest("base64url");
  const a = Buffer.from(sig, "utf8");
  const b = Buffer.from(expectedSig, "utf8");
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as OAuthStatePayload;
    if (!parsed.userId || !parsed.redirectOrigin || typeof parsed.iat !== "number") return null;
    if (Date.now() - parsed.iat > STATE_TTL_MS || parsed.iat > Date.now() + 60_000) return null;
    return parsed;
  } catch {
    return null;
  }
}
