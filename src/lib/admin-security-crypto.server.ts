import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";

/** 30-day trusted device lifetime before mandatory re-verification. */
export const ADMIN_TRUST_DURATION_MS = 30 * 24 * 60 * 60 * 1000;
/** Short 5-minute window for critical action step-up tokens. */
export const STEP_UP_TTL_MS = 5 * 60 * 1000;
/** Email OTP validity window (10 minutes). */
export const EMAIL_OTP_TTL_MS = 10 * 60 * 1000;
/** Max wrong guesses allowed per Email OTP challenge. */
export const EMAIL_OTP_MAX_ATTEMPTS = 5;

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const TOTP_STEP_SECONDS = 30;
const TOTP_DIGITS = 6;

const EPHEMERAL_FALLBACK_KEY = randomBytes(32).toString("hex");

export function getSecuritySecret(): string {
  const explicit = process.env["ADMIN_SECURITY_SECRET"]?.trim();
  if (explicit && explicit.length >= 16) return explicit;
  const backupKey = process.env["BACKUP_ENCRYPTION_KEY"]?.trim();
  if (backupKey && backupKey.length >= 16) return backupKey;
  return EPHEMERAL_FALLBACK_KEY;
}

export function hasPersistentSecuritySecret(): boolean {
  const explicit = process.env["ADMIN_SECURITY_SECRET"]?.trim();
  const backupKey = process.env["BACKUP_ENCRYPTION_KEY"]?.trim();
  return Boolean((explicit && explicit.length >= 16) || (backupKey && backupKey.length >= 16));
}

export function encodeBase32(buf: Buffer): string {
  let bits = 0;
  let value = 0;
  let out = "";
  for (const byte of buf) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += BASE32_ALPHABET[(value >>> (bits - 5)) & 31]!;
      bits -= 5;
    }
  }
  if (bits > 0) {
    out += BASE32_ALPHABET[(value << (5 - bits)) & 31]!;
  }
  return out;
}

export function decodeBase32(input: string): Buffer {
  const clean = input.toUpperCase().replace(/[^A-Z2-7]/g, "");
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];
  for (const ch of clean) {
    const idx = BASE32_ALPHABET.indexOf(ch);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

/** Generates a 160-bit Base32 secret compatible with Google Authenticator. */
export function generateTotpSecretBase32(): string {
  return encodeBase32(randomBytes(20));
}

export function buildOtpAuthUri(accountEmail: string, secretBase32: string, issuer = "AYMO DIGITAL Admin"): string {
  const label = encodeURIComponent(`${issuer}:${accountEmail}`);
  const params = new URLSearchParams({
    secret: secretBase32,
    issuer,
    algorithm: "SHA1",
    digits: String(TOTP_DIGITS),
    period: String(TOTP_STEP_SECONDS),
  });
  return `otpauth://totp/${label}?${params.toString()}`;
}

/** RFC 6238 TOTP code for a specific 30-second time step counter. */
export function computeTotpAtStep(secretBase32: string, stepCounter: number): string {
  const key = decodeBase32(secretBase32);
  const counterBuf = Buffer.alloc(8);
  const high = Math.floor(stepCounter / 0x100000000);
  const low = stepCounter >>> 0;
  counterBuf.writeUInt32BE(high, 0);
  counterBuf.writeUInt32BE(low, 4);

  const hmac = createHmac("sha1", key).update(counterBuf).digest();
  const offset = hmac[hmac.length - 1]! & 0x0f;
  const code =
    ((hmac[offset]! & 0x7f) << 24) |
    ((hmac[offset + 1]! & 0xff) << 16) |
    ((hmac[offset + 2]! & 0xff) << 8) |
    (hmac[offset + 3]! & 0xff);
  return String(code % 10 ** TOTP_DIGITS).padStart(TOTP_DIGITS, "0");
}

export function currentTotpStep(nowMs = Date.now()): number {
  return Math.floor(nowMs / 1000 / TOTP_STEP_SECONDS);
}

/**
 * Verifies a 6-digit Google Authenticator TOTP code with ±1 step drift tolerance
 * and replay protection (`lastUsedStep`). Returns the matched step or null.
 */
export function verifyTotpCode(
  secretBase32: string,
  submittedCode: string,
  options: { nowMs?: number; lastUsedStep?: number | null; window?: number } = {},
): number | null {
  const clean = submittedCode.replace(/\s+/g, "");
  if (!/^\d{6}$/.test(clean)) return null;
  const nowStep = currentTotpStep(options.nowMs ?? Date.now());
  const window = options.window ?? 1;
  const providedBuf = Buffer.from(clean, "utf8");

  for (let delta = -window; delta <= window; delta++) {
    const candidateStep = nowStep + delta;
    if (options.lastUsedStep != null && candidateStep <= options.lastUsedStep) {
      continue;
    }
    const expected = computeTotpAtStep(secretBase32, candidateStep);
    const expectedBuf = Buffer.from(expected, "utf8");
    if (expectedBuf.length === providedBuf.length && timingSafeEqual(expectedBuf, providedBuf)) {
      return candidateStep;
    }
  }
  return null;
}

/** Cryptographically random 6-digit Email OTP code. */
export function generateEmailOtpCode(): string {
  return String(randomInt(100000, 1000000));
}

export function hashEmailOtp(code: string, challengeSalt: string, secret: string): string {
  return createHmac("sha256", secret).update(`${challengeSalt}:${code.trim()}`, "utf8").digest("hex");
}

export function verifyEmailOtpHash(
  code: string,
  challengeSalt: string,
  expectedHex: string,
  secret: string,
): boolean {
  const clean = code.replace(/\s+/g, "");
  if (!/^\d{6}$/.test(clean)) return false;
  const computed = Buffer.from(hashEmailOtp(clean, challengeSalt, secret), "hex");
  const expected = Buffer.from(expectedHex, "hex");
  if (computed.length !== expected.length) return false;
  return timingSafeEqual(computed, expected);
}

export function hashSecurityValue(raw: string, secret: string): string {
  return createHmac("sha256", secret).update(raw, "utf8").digest("hex");
}

export function maskIpAddress(ip: string): string {
  const clean = ip.trim();
  if (!clean) return "unknown";
  if (clean.includes(":")) {
    const parts = clean.split(":");
    return `${parts.slice(0, 2).join(":")}:****`;
  }
  const parts = clean.split(".");
  if (parts.length === 4) {
    return `${parts[0]}.${parts[1]}.***.***`;
  }
  return clean.slice(0, 4) + "***";
}

export function summarizeUserAgent(ua: string | null | undefined): string {
  const raw = (ua || "").trim();
  if (!raw) return "Unknown browser";
  let browser = "Browser";
  if (/Edg\//i.test(raw)) browser = "Edge";
  else if (/Chrome\//i.test(raw) && !/Edg\//i.test(raw)) browser = "Chrome";
  else if (/Firefox\//i.test(raw)) browser = "Firefox";
  else if (/Safari\//i.test(raw) && !/Chrome\//i.test(raw)) browser = "Safari";

  let os = "Unknown OS";
  if (/Windows/i.test(raw)) os = "Windows";
  else if (/Macintosh|Mac OS X/i.test(raw)) os = "macOS";
  else if (/iPhone|iPad/i.test(raw)) os = "iOS";
  else if (/Android/i.test(raw)) os = "Android";
  else if (/Linux/i.test(raw)) os = "Linux";

  return `${browser} on ${os}`;
}

export interface StepUpPayload {
  userId: string;
  action: string;
  ipHash: string;
  exp: number;
  nonce: string;
}

function deriveTokenKey(secret: string): Buffer {
  return createHash("sha256").update(`aymo-stepup:${secret}`, "utf8").digest();
}

export function signStepUpToken(
  payload: Omit<StepUpPayload, "exp" | "nonce">,
  secret: string,
  ttlMs = STEP_UP_TTL_MS,
): string {
  const body: StepUpPayload = {
    userId: payload.userId,
    action: payload.action,
    ipHash: payload.ipHash,
    exp: Date.now() + ttlMs,
    nonce: randomBytes(12).toString("base64url"),
  };
  const encoded = Buffer.from(JSON.stringify(body), "utf8").toString("base64url");
  const sig = createHmac("sha256", deriveTokenKey(secret)).update(encoded, "utf8").digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyStepUpToken(
  token: string | null | undefined,
  expected: { userId: string; action: string; ipHash: string },
  secret: string,
): boolean {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return false;
  const expectedSig = createHmac("sha256", deriveTokenKey(secret)).update(encoded, "utf8").digest("base64url");
  const a = Buffer.from(sig, "utf8");
  const b = Buffer.from(expectedSig, "utf8");
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as StepUpPayload;
    if (parsed.exp < Date.now()) return false;
    if (parsed.userId !== expected.userId) return false;
    if (parsed.action !== expected.action && parsed.action !== "*") return false;
    if (parsed.ipHash !== expected.ipHash) return false;
    return true;
  } catch {
    return false;
  }
}
