import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { createSeedPricingState } from "@/lib/pricing-seed";
import {
  resolveCurrencyForCountry,
  type DisplayCurrency,
  type GeoResolution,
  type PricingStoreState,
} from "@/lib/pricing-types";

const STATE_FILE = path.join("/tmp", "aymo-pricing-store-v1.json");
let sessionSecret: string | null = null;

function getSessionSecret(): string {
  if (sessionSecret) return sessionSecret;
  sessionSecret =
    process.env["PRICING_ADMIN_SESSION_SECRET"] || crypto.randomBytes(32).toString("hex");
  return sessionSecret;
}

// In-memory store cached per server process; synced to /tmp in non-Supabase preview mode.
let cachedState: PricingStoreState | null = null;

const COUNTRY_NAMES: Record<string, string> = {
  PK: "Pakistan",
  US: "United States",
  GB: "United Kingdom",
  AE: "United Arab Emirates",
  CA: "Canada",
  AU: "Australia",
  DE: "Germany",
  FR: "France",
  SA: "Saudi Arabia",
  QA: "Qatar",
  KW: "Kuwait",
  OM: "Oman",
  IN: "India",
  SG: "Singapore",
  MY: "Malaysia",
  NL: "Netherlands",
  IE: "Ireland",
  TR: "Turkey",
};

export function isSupabaseServerConfigured(): boolean {
  return Boolean(process.env["SUPABASE_URL"] && process.env["SUPABASE_SERVICE_ROLE_KEY"]);
}

export function loadPricingState(): PricingStoreState {
  if (cachedState) return cachedState;
  try {
    if (fs.existsSync(STATE_FILE)) {
      const raw = fs.readFileSync(STATE_FILE, "utf8");
      const parsed = JSON.parse(raw) as PricingStoreState;
      if (parsed && Array.isArray(parsed.services) && Array.isArray(parsed.tiers)) {
        cachedState = parsed;
        return cachedState;
      }
    }
  } catch {
    // Fall back to fresh seed state
  }
  cachedState = createSeedPricingState();
  return cachedState;
}

export function savePricingState(next: PricingStoreState): PricingStoreState {
  next.updatedAt = new Date().toISOString();
  cachedState = next;
  try {
    fs.writeFileSync(STATE_FILE, JSON.stringify(next), "utf8");
  } catch {
    // Serverless read-only filesystems fall back to in-memory cache
  }
  return next;
}

export async function syncStateFromSupabaseIfConfigured(): Promise<PricingStoreState> {
  const local = loadPricingState();
  if (!isSupabaseServerConfigured()) return local;

  try {
    const { supabaseAdmin: typed } = await import("@/integrations/supabase/legacy-client.server");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const admin = typed as any;
    const { data: rows } = await admin
      .from("pricing_geolocation_settings")
      .select("*")
      .eq("id", "default")
      .maybeSingle();

    if (rows) {
      local.geoSettings = {
        autoDetectEnabled: Boolean(rows.auto_detect_enabled),
        pakistanCountryCode: String(rows.pakistan_country_code || "PK").toUpperCase(),
        pakistanCurrency: "PKR",
        internationalCurrency: "USDT",
        fallbackCurrency: rows.fallback_currency === "PKR" ? "PKR" : "USDT",
        fallbackNotice: String(rows.fallback_notice || local.geoSettings.fallbackNotice),
        allowAdminTestOverride: Boolean(rows.allow_admin_test_override),
        internalFxRatePkrPerUsdt: rows.internal_fx_rate_pkr_per_usdt ? Number(rows.internal_fx_rate_pkr_per_usdt) : null,
        internalFxSource: String(rows.internal_fx_source || ""),
        internalFxUpdatedAt: rows.internal_fx_updated_at ? String(rows.internal_fx_updated_at) : null,
      };
    }
  } catch {
    // Migration 0012 may not be applied yet on Supabase — keep state intact
  }
  return local;
}

function countryNameFor(code: string): string {
  const upper = code.trim().toUpperCase();
  return COUNTRY_NAMES[upper] ?? (upper || "Unknown");
}

/**
 * Uses trusted edge country headers only; caller-supplied IPs are never looked up.
 * NEVER uses browser language, Accept-Language, or timezone.
 * NEVER exposes raw visitor IP addresses.
 */
export async function resolveVisitorGeo(
  request: Request,
  state: PricingStoreState,
  opts?: { testCountry?: string | null; trackVisit?: boolean },
): Promise<GeoResolution> {
  const settings = state.geoSettings;
  const pkCode = (settings.pakistanCountryCode || "PK").toUpperCase();

  const finish = (res: GeoResolution): GeoResolution => {
    if (opts?.trackVisit && res.source !== "test_override") {
      recordAnonymizedGeoStat(state, res.countryCode, res.currency);
    }
    return res;
  };

  // 1. Optional temporary test override (testing & admin verification only).
  const rawOverride = (opts?.testCountry || request.headers.get("x-geo-override") || "").trim().toUpperCase();
  if (rawOverride && settings.allowAdminTestOverride) {
    if (rawOverride === "FAIL") {
      return finish({
        countryCode: "UNKNOWN",
        countryName: "Unverified (Simulated Failure)",
        currency: settings.fallbackCurrency,
        isPakistan: settings.fallbackCurrency === "PKR",
        verified: false,
        fallbackUsed: true,
        source: "test_override",
        notice: settings.fallbackNotice,
      });
    }
    if (/^[A-Z]{2}$/.test(rawOverride)) {
      const currency = resolveCurrencyForCountry(rawOverride, pkCode, settings.fallbackCurrency);
      return finish({
        countryCode: rawOverride,
        countryName: countryNameFor(rawOverride),
        currency,
        isPakistan: currency === "PKR",
        verified: true,
        fallbackUsed: false,
        source: "test_override",
        notice: `Test override active (${rawOverride} → ${currency}). Normal visitors still use automatic IP detection.`,
      });
    }
  }

  if (!settings.autoDetectEnabled) {
    return finish({
      countryCode: "UNKNOWN",
      countryName: "Auto-detection paused",
      currency: settings.fallbackCurrency,
      isPakistan: settings.fallbackCurrency === "PKR",
      verified: false,
      fallbackUsed: true,
      source: "fallback",
      notice: settings.fallbackNotice,
    });
  }

  // 2. Trusted edge/CDN IP country headers (Vercel, Cloudflare, Cloud Run/GCP, etc.)
  const headerCandidates = [
    request.headers.get("x-vercel-ip-country"),
    request.headers.get("cf-ipcountry"),
  ];
  for (const cand of headerCandidates) {
    const code = String(cand ?? "").trim().toUpperCase();
    if (/^[A-Z]{2}$/.test(code) && code !== "XX" && code !== "T1" && code !== "ZZ") {
      const currency = resolveCurrencyForCountry(code, pkCode, settings.fallbackCurrency);
      return finish({
        countryCode: code,
        countryName: countryNameFor(code),
        currency,
        isPakistan: currency === "PKR",
        verified: true,
        fallbackUsed: false,
        source: "header",
        notice: "",
      });
    }
  }

  // 3. Safe fallback when the hosting edge provides no trusted country header.
  return finish({
    countryCode: "UNKNOWN",
    countryName: "Unverified Location",
    currency: settings.fallbackCurrency,
    isPakistan: settings.fallbackCurrency === "PKR",
    verified: false,
    fallbackUsed: true,
    source: "fallback",
    notice: settings.fallbackNotice,
  });
}

function recordAnonymizedGeoStat(
  state: PricingStoreState,
  countryCode: string,
  currencyServed: DisplayCurrency,
): void {
  const safeCode = /^[A-Z]{2}$/.test(countryCode) ? countryCode : "UNKNOWN";
  const today = new Date().toISOString().slice(0, 10);
  const existing = state.geoStats.find(
    (s) => s.countryCode === safeCode && s.currencyServed === currencyServed && s.statDate === today,
  );
  if (existing) {
    existing.visitCount += 1;
  } else {
    state.geoStats.push({ countryCode: safeCode, currencyServed, statDate: today, visitCount: 1 });
    if (state.geoStats.length > 500) state.geoStats.splice(0, state.geoStats.length - 500);
  }
  savePricingState(state);
}

// ── Admin Auth (Supabase JWT when configured; scrypt passcode claim for preview) ──

export function hashPasscode(passcode: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(passcode, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPasscodeHash(passcode: string, stored: string): boolean {
  const [salt, expectedHex] = stored.split(":");
  if (!salt || !expectedHex) return false;
  const actual = crypto.scryptSync(passcode, salt, 64);
  const expected = Buffer.from(expectedHex, "hex");
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

export function issuePreviewAdminToken(): string {
  const payload = Buffer.from(
    JSON.stringify({ role: "pricing_admin", exp: Date.now() + 8 * 3600_000 }),
  ).toString("base64url");
  const sig = crypto.createHmac("sha256", getSessionSecret()).update(payload).digest("base64url");
  return `pm.${payload}.${sig}`;
}

function verifyPreviewAdminToken(token: string): boolean {
  if (!token.startsWith("pm.")) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [, payload, sig] = parts;
  if (!payload || !sig) return false;
  const expected = crypto.createHmac("sha256", getSessionSecret()).update(payload).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      role?: string;
      exp?: number;
    };
    return parsed.role === "pricing_admin" && typeof parsed.exp === "number" && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

export type AdminAuthResult =
  | { ok: true; actor: string; mode: "supabase" | "preview" }
  | { ok: false; status: number; error: string; needsSetup?: boolean; mode: "supabase" | "preview" };

export async function verifyPricingAdminRequest(request: Request): Promise<AdminAuthResult> {
  const authHeader = request.headers.get("authorization") ?? "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";

  if (isSupabaseServerConfigured()) {
    if (!token || token.split(".").length !== 3 || token.startsWith("pm.")) {
      return { ok: false, status: 401, error: "Admin sign-in required", mode: "supabase" };
    }
    try {
      const { supabaseAdmin: typed } = await import("@/integrations/supabase/legacy-client.server");
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const admin = typed as any;
      const { data: userRes, error } = await admin.auth.getUser(token);
      const user = userRes?.user;
      if (error || !user?.id) {
        return { ok: false, status: 401, error: "Invalid or expired session", mode: "supabase" };
      }
      const { data: roleRow } = await admin
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .eq("role", "admin")
        .maybeSingle();
      if (roleRow?.role === "admin") {
        return { ok: true, actor: user.email || user.id, mode: "supabase" };
      }
      return { ok: false, status: 403, error: "Admin role required", mode: "supabase" };
    } catch {
      return { ok: false, status: 401, error: "Could not verify admin session", mode: "supabase" };
    }
  }

  // Non-Supabase preview mode: check HMAC Bearer token issued by passcode/claim exchange.
  if (token && verifyPreviewAdminToken(token)) {
    return { ok: true, actor: "preview-admin", mode: "preview" };
  }
  const envPasscode = (process.env["PRICING_ADMIN_PASSCODE"] ?? "").trim();
  const hasCredential = Boolean(envPasscode);
  return {
    ok: false,
    status: 401,
    error: hasCredential ? "Enter your pricing admin passcode" : "Pricing admin login is not configured on the server",
    needsSetup: !hasCredential,
    mode: "preview",
  };
}

export function appendHistory(
  state: PricingStoreState,
  entry: Omit<PricingStoreState["history"][number], "id" | "createdAt">,
): void {
  state.history.unshift({
    ...entry,
    id: `hist-${crypto.randomUUID().slice(0, 8)}`,
    createdAt: new Date().toISOString(),
  });
  if (state.history.length > 250) {
    state.history.length = 250;
  }
}

export function safeExternalUrl(raw: string): string {
  const val = raw.trim();
  if (!val) return "";
  try {
    const u = new URL(val);
    if (u.protocol === "http:" || u.protocol === "https:") return u.toString();
  } catch {
    // Reject invalid or non-http(s) URLs
  }
  return "";
}
