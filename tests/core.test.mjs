import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import { BRAND, abs } from "../src/lib/brand.ts";
import {
  cleanMetaPayload,
  DEFAULT_META_PIXEL_ID,
  isInternalTrackingPath,
  isValidMetaPixelId,
  sanitizeEventValue,
} from "../src/lib/meta-pixel/config.ts";
import {
  buildSsrPixelArtifacts,
  extractCleanPixelValue,
  validatePixelValue,
} from "../src/lib/pixels-engine.ts";
import {
  classifyLinkClick,
  isPrivateAnalyticsPath,
  parseUserAgentInfo,
  resolveTrafficSource,
} from "../src/lib/analytics-config.ts";
import { buildAnalyticsSummary } from "../src/lib/analytics-summary.ts";
import {
  getSupabaseServerConfigIssue,
  getSupabaseServerKey,
  getSupabaseServerUrl,
  isSupabaseServerReady,
} from "../src/integrations/supabase/server-env.ts";
import { assertAdmin, cleanEmail, cleanPassword } from "../src/lib/portal-helpers.server.ts";
import { auditInputSchema, normaliseAuditUrl } from "../src/lib/audit-helpers.ts";
import {
  mediaObjectPath,
  mediaStorageValue,
  parsePrivateMediaMessage,
  PRIVATE_MEDIA_URL_TTL_SECONDS,
  safeExternalFileUrl,
} from "../src/lib/storage-links.ts";
import {
  decryptSecret,
  encryptSecret,
  signOAuthState,
  verifyCronSecretHeader,
  verifyOAuthState,
} from "../src/lib/backup-crypto.server.ts";
import {
  BACKUP_TABLE_CATALOG,
  DEFAULT_BACKUP_TABLES,
  sanitizeSelectedTables,
} from "../src/lib/backup-tables.ts";
import {
  LEGACY_SERVICE_SLUG_ALIASES,
  resolveServiceSlug,
  services as SERVICE_CATALOG,
} from "../src/lib/services-data.ts";
import {
  ADMIN_TRUST_DURATION_MS,
  buildOtpAuthUri,
  computeTotpAtStep,
  currentTotpStep,
  generateEmailOtpCode,
  generateTotpSecretBase32,
  hashEmailOtp,
  maskIpAddress,
  signStepUpToken,
  summarizeUserAgent,
  verifyEmailOtpHash,
  verifyStepUpToken,
  verifyTotpCode,
} from "../src/lib/admin-security-crypto.server.ts";
import {
  INTEGRATION_FIELD_CATALOG,
  PLATFORM_PIXEL_CATALOG,
} from "../src/lib/integrations-catalog.ts";
import {
  maskSecretHint,
  normalizeWhatsAppNumber,
} from "../src/lib/integrations.server.ts";
import { classifyDbError } from "../src/lib/db-errors.ts";

test("brand configuration uses AYMO DIGITAL, empty dynamic contacts, and accurate leadership", () => {
  assert.equal(BRAND.name, "AYMO DIGITAL");
  assert.equal(BRAND.url, "https://aymo.digital");
  assert.equal(BRAND.contact.emailGeneral, "");
  assert.equal(BRAND.contact.emailSupport, "");
  assert.equal(BRAND.contact.phonePK, "");
  assert.equal(BRAND.contact.phoneUK, "");
  assert.equal(BRAND.addresses.length, 0);
  assert.equal(BRAND.founders[0]?.name, "Moez Rehman");
  assert.equal(BRAND.partners[0]?.name, "Malaika Jahangir");
  assert.equal(abs("/services"), "https://aymo.digital/services");
  assert.equal(abs("services/seo"), "https://aymo.digital/services/seo");
  assert.equal(abs("https://example.com/a"), "https://example.com/a");
});

test("cleanEmail trims, lowercases, and rejects invalid addresses", () => {
  assert.equal(cleanEmail("  User@Aymo.Digital "), "user@aymo.digital");
  assert.throws(() => cleanEmail("not-an-email"));
  assert.throws(() => cleanEmail(""));
  assert.throws(() => cleanEmail("a@b"));
});

test("cleanPassword enforces minimum 8 character length", () => {
  assert.equal(cleanPassword("strongPass1"), "strongPass1");
  assert.throws(() => cleanPassword("short"));
  assert.throws(() => cleanPassword("1234567"));
});

test("assertAdmin rejects missing userId", async () => {
  await assert.rejects(() => assertAdmin({ userId: "" }), /Unauthorized/);
});

test("assertAdmin relies on the database role check only", () => {
  const source = fs.readFileSync(
    path.resolve("src/lib/portal-helpers.server.ts"),
    "utf8",
  );
  assert.equal(source.includes('includes("admin")'), false);
  assert.equal(/user\??\.user_metadata/.test(source), false);
  assert.equal(source.includes("app_metadata"), false);
  assert.ok(source.includes('rpc("has_role"'));
});

test("assertAdmin accepts only the database-confirmed admin role", async () => {
  await assert.rejects(() => assertAdmin({ userId: "user-1", supabase: { rpc: async () => ({ data: false, error: null }) } }), /Forbidden/);
  await assert.doesNotReject(() => assertAdmin({ userId: "admin-1", supabase: { rpc: async () => ({ data: true, error: null }) } }));
});

test("private uploads store paths and open with short-lived signed links", () => {
  const path = "chat/client-1/voice note.webm";
  const stored = mediaStorageValue(path);
  assert.equal(mediaObjectPath(stored), path);
  assert.equal(PRIVATE_MEDIA_URL_TTL_SECONDS, 600);
  const legacy = `https://files.example/storage/v1/object/sign/media/${encodeURIComponent(path)}?token=old`;
  assert.equal(mediaObjectPath(legacy), path);
  assert.deepEqual(parsePrivateMediaMessage(`voice [[private-media:${encodeURIComponent(path)}]]`), { body: "voice", path });
  assert.equal(safeExternalFileUrl("javascript:alert(1)"), null);
});

test("staff documents use the module-gated private media link", () => {
  const adminSource = fs.readFileSync(path.resolve("src/routes/_authenticated/admin.staff.tsx"), "utf8");
  const staffSource = fs.readFileSync(path.resolve("src/routes/staff.documents.tsx"), "utf8");
  assert.ok(adminSource.includes("mediaStorageValue(path)"));
  assert.ok(adminSource.includes("<SecureMediaLink value={d.url}"));
  assert.ok(staffSource.includes("<SecureMediaLink key={d.id} value={d.url}"));
  assert.equal(adminSource.includes("60 * 60 * 24 * 365 * 50"), false);
});

test("send-email route requires Bearer auth and rate limits", () => {
  const source = fs.readFileSync(
    path.resolve("src/routes/api/send-email.ts"),
    "utf8",
  );
  assert.equal(source.includes("authorizeSender"), true);
  assert.equal(source.includes("checkRateLimit"), true);
  assert.equal(source.includes("no-reply@aymo.digital"), true);
  assert.equal(source.includes('from("staff_members")'), false);
  assert.ok(source.includes('from("user_roles")'));
});

test("pricing preview admin cannot claim the first passcode", () => {
  const source = fs.readFileSync(path.resolve("src/routes/api/pricing/admin.ts"), "utf8");
  assert.ok(source.includes('if (action === "authClaim")'));
  assert.ok(source.includes('status: 403'));
  assert.equal(source.includes("state.adminPasscodeHash ="), false);
  const store = fs.readFileSync(path.resolve("src/lib/pricing-store.server.ts"), "utf8");
  const auth = store.slice(store.indexOf("export async function verifyPricingAdminRequest"));
  assert.equal(auth.includes("state.adminPasscodeHash"), false);
});

test("audit URL helpers normalize and validate URLs", () => {
  assert.equal(normaliseAuditUrl("aymo.digital"), "https://aymo.digital");
  assert.equal(normaliseAuditUrl("http://aymo.digital"), "http://aymo.digital");
  assert.equal(auditInputSchema.safeParse({ url: "aymo.digital" }).success, true);
  assert.equal(auditInputSchema.safeParse({ url: "a" }).success, false);
});

test("all portfolio gallery WebP assets referenced in work.tsx exist", () => {
  const workSource = fs.readFileSync(path.resolve("src/routes/work.tsx"), "utf8");
  const refs = [...workSource.matchAll(/(\/portfolio\/[^"']+\.webp)/g)].map((m) => m[1]);
  assert.ok(refs.length > 0, "Expected portfolio WebP references in work.tsx");
  for (const ref of refs) {
    assert.ok(
      fs.existsSync(path.join("public", ref)),
      `Missing portfolio asset: public${ref}`,
    );
  }
});

test("no native alert, confirm, or prompt calls remain in src/", () => {
  const bad = [];
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(ts|tsx)$/.test(entry.name)) {
        const text = fs.readFileSync(full, "utf8");
        if (/\b(alert|confirm|prompt)\(/.test(text)) {
          bad.push(full);
        }
      }
    }
  }
  walk("src");
  assert.deepEqual(bad, []);
});

test("no leftover Veloura Apparel brand references remain in src/", () => {
  const hits = [];
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(ts|tsx)$/.test(entry.name)) {
        const text = fs.readFileSync(full, "utf8");
        if (/veloura|luxury apparel/i.test(text)) hits.push(full);
      }
    }
  }
  walk("src");
  assert.deepEqual(hits, []);
});

test("use-chat openDirectConversation intersects current user and recipient", () => {
  const source = fs.readFileSync(path.resolve("src/lib/use-chat.ts"), "utf8");
  const start = source.indexOf("async function openDirectConversation");
  assert.ok(start !== -1, "openDirectConversation missing");
  const slice = source.slice(start, start + 1400);
  assert.ok(slice.includes("me.userId"), "must query current user's direct conversations");
  assert.ok(slice.includes("other.user_id"), "must intersect with recipient user_id");
  assert.ok(slice.includes("last_message_at") === false || source.includes("last_message_at"));
});

test("contact form writes to bookings table in booking mode", () => {
  const source = fs.readFileSync(path.resolve("src/routes/contact.tsx"), "utf8");
  assert.ok(source.includes('from("bookings")'), "contact form must save booking requests to bookings table");
  assert.ok(source.includes("website_booking_form"), "contact form must tag booking submissions");
});

test("NewsletterCta never fakes success inside catch block", () => {
  const source = fs.readFileSync(path.resolve("src/components/site.tsx"), "utf8");
  const idx = source.indexOf("function NewsletterCta");
  assert.ok(idx !== -1, "NewsletterCta missing");
  const body = source.slice(idx, idx + 2200);
  const catchIdx = body.indexOf("catch");
  assert.ok(catchIdx !== -1);
  const catchBody = body.slice(catchIdx, catchIdx + 300);
  assert.equal(catchBody.includes('setStatus("success")'), false);
});

test("ClientDedicatedChat avoids substring 'am' staff misclassification and DeptPortal supports admin/manager access", () => {
  const chatSrc = fs.readFileSync(path.resolve("src/components/chat/ClientDedicatedChat.tsx"), "utf8");
  assert.equal(chatSrc.includes('.includes("am")'), false);
  assert.ok(chatSrc.includes("MediaRecorder"), "voice notes must use real MediaRecorder");
  assert.ok(chatSrc.includes("classifySender"), "should use explicit sender classification");

  const deptSrc = fs.readFileSync(path.resolve("src/departments/shared/DeptPortal.tsx"), "utf8");
  assert.ok(deptSrc.includes("canSwitchDepartments"), "admins/managers should be able to switch departments");
  assert.ok(deptSrc.includes("isAdmin"), "admins should have access to department portals");
});

test("directors use dedicated /directors/$slug route, local portraits, and iOS glass theme", () => {
  assert.ok(fs.existsSync(path.resolve("src/routes/directors.index.tsx")));
  assert.ok(fs.existsSync(path.resolve("src/routes/directors.$slug.tsx")));
  assert.equal(fs.existsSync(path.resolve("src/routes/directors.tsx")), false);
  assert.ok(fs.existsSync(path.resolve("public/moez-rehman.jpg")));
  assert.ok(fs.existsSync(path.resolve("public/malaika-jahangir.jpg")));

  const dirIndex = fs.readFileSync(path.resolve("src/routes/directors.index.tsx"), "utf8");
  assert.ok(dirIndex.includes('to="/directors/$slug"'));
  assert.ok(dirIndex.includes("line-clamp-3"));

  const css = fs.readFileSync(path.resolve("src/styles.css"), "utf8");
  assert.ok(css.includes("--glass-surface: rgba(255, 255, 255, 0.60)"));
  assert.ok(css.includes("--card: rgba(255, 255, 255, 0.60)"));
  assert.ok(css.includes("@utility ios-glass-card"));

  const teamSrc = fs.readFileSync(path.resolve("src/routes/team.tsx"), "utf8");
  assert.ok(teamSrc.includes("size-28"));

  const sql = fs.readFileSync(path.resolve("drizzle/migrations/0011_team_profiles_ios_sync.sql"), "utf8");
  for (const col of ["slug", "department", "long_bio", "expertise", "achievements", "personal_message", "is_director"]) {
    assert.ok(sql.includes(col), `Migration missing column ${col}`);
  }
});

test("useLocalTime initializes deterministically to avoid SSR hydration mismatches", () => {
  for (const file of ["src/components/site.tsx", "src/routes/contact.tsx"]) {
    const src = fs.readFileSync(path.resolve(file), "utf8");
    const idx = src.indexOf("function useLocalTime");
    assert.ok(idx !== -1, `useLocalTime missing in ${file}`);
    const body = src.slice(idx, idx + 450);
    assert.ok(body.includes('useState("--:--")'), `${file} must use deterministic initial state`);
    assert.ok(body.includes("tick();"), `${file} must compute live time inside useEffect`);
  }
});

test("SEO hygiene: page-seo omits meta_keywords and server.ts applies security and X-Robots-Tag headers", () => {
  const pageSeo = fs.readFileSync(path.resolve("src/lib/page-seo.ts"), "utf8");
  assert.equal(pageSeo.includes("meta_keywords"), false, "page-seo.ts must not inject meta_keywords");
  assert.ok(pageSeo.includes("buildAbsoluteUrl"), "page-seo.ts must normalize canonical URLs");

  const serverSrc = fs.readFileSync(path.resolve("src/server.ts"), "utf8");
  for (const header of [
    "X-Content-Type-Options",
    "Referrer-Policy",
    "Permissions-Policy",
    "Strict-Transport-Security",
    "X-Robots-Tag",
  ]) {
    assert.ok(serverSrc.includes(header), `server.ts missing header ${header}`);
  }

  for (const privRoute of ["src/routes/clients.tsx", "src/routes/staff.tsx", "src/routes/clients.index.tsx"]) {
    const src = fs.readFileSync(path.resolve(privRoute), "utf8");
    assert.ok(src.includes("noindex, nofollow"), `${privRoute} must declare noindex, nofollow`);
  }
});

test("SEO inventory includes Phase 4 hubs and uses real Service title/summary fields", () => {
  const inv = fs.readFileSync(path.resolve("src/lib/seo-inventory.ts"), "utf8");
  for (const url of ['"/resources"', '"/guides"', '"/reviews"', "/blog/category/"]) {
    assert.ok(inv.includes(url), `seo-inventory.ts missing ${url}`);
  }
  assert.equal(inv.includes("s.seoTitle"), false, "seo-inventory must not reference undefined s.seoTitle");
  assert.equal(inv.includes("s.tagline"), false, "seo-inventory must not reference undefined s.tagline");
  assert.ok(inv.includes("s.title"), "seo-inventory must use s.title");
  assert.ok(inv.includes("s.summary"), "seo-inventory must use s.summary");
});

test("Phases 12-23: content intelligence, blog TOC, audit engine, and audit logs", () => {
  const ciSrc = fs.readFileSync(path.resolve("src/lib/content-intelligence.ts"), "utf8");
  for (const fn of [
    "slugifyHeading",
    "computeReadability",
    "analyzeArticleAeo",
    "analyzeServiceAeo",
    "analyzeGeoEntityConsistency",
    "detectKeywordCannibalization",
    "suggestInternalLinks",
    "buildTopicClusters",
    "analyzeImageAsset",
  ]) {
    assert.ok(ciSrc.includes(`export function ${fn}`), `content-intelligence missing ${fn}`);
  }

  const blogSrc = fs.readFileSync(path.resolve("src/routes/blog.$slug.tsx"), "utf8");
  assert.ok(blogSrc.includes('aria-label="Table of contents"'));

  const aiVisSrc = fs.readFileSync(path.resolve("src/routes/_authenticated/admin.seo.ai-visibility.tsx"), "utf8");
  assert.ok(aiVisSrc.includes("analyzeGeoEntityConsistency"));
  assert.ok(aiVisSrc.includes("analyzeArticleAeo"));
  assert.ok(aiVisSrc.includes("AI_VISIBILITY_API_KEY"));

  assert.ok(fs.existsSync(path.resolve("src/routes/_authenticated/admin.seo.content.tsx")));
  const seoLayout = fs.readFileSync(path.resolve("src/routes/_authenticated/admin.seo.tsx"), "utf8");
  assert.ok(seoLayout.includes("/admin/seo/content"));

  const locSrc = fs.readFileSync(path.resolve("src/routes/_authenticated/admin.seo.locations.tsx"), "utf8");
  assert.ok(locSrc.includes("NAP Consistency"));

  const mediaSrc = fs.readFileSync(path.resolve("src/routes/_authenticated/admin.seo.media.tsx"), "utf8");
  assert.ok(mediaSrc.includes("analyzeImageAsset"));

  const invSrc = fs.readFileSync(path.resolve("src/lib/seo-inventory.ts"), "utf8");
  for (const code of ["ORPHAN_PAGE", "KEYWORD_CANNIBALIZATION", "DESCRIPTION_TOO_SHORT"]) {
    assert.ok(invSrc.includes(code), `seo-inventory missing ${code}`);
  }

  const storeSrc = fs.readFileSync(path.resolve("src/lib/seo-store.ts"), "utf8");
  assert.ok(storeSrc.includes("logSeoAuditEvent"), "seo-store must log admin SEO changes");
  assert.ok(storeSrc.includes("brand_settings.update"));
  assert.ok(storeSrc.includes("business_locations.upsert"));
});

test("backup crypto supports AES-256-GCM round-trip, HMAC OAuth state, and timing-safe cron auth", () => {
  const key = "test-backup-encryption-key-32-chars!";
  const secret = "refresh-token-value-12345";
  const enc = encryptSecret(secret, key);
  assert.ok(enc.startsWith("v1."));
  assert.equal(enc.includes(secret), false);
  assert.equal(decryptSecret(enc, key).toString("utf8"), secret);
  assert.throws(() => decryptSecret(enc, "wrong-encryption-key-123456"));

  const state = signOAuthState(
    { userId: "admin-1", redirectOrigin: "https://aymo.digital" },
    key,
  );
  const parsed = verifyOAuthState(state, key);
  assert.equal(parsed?.userId, "admin-1");
  assert.equal(parsed?.redirectOrigin, "https://aymo.digital");
  assert.equal(verifyOAuthState(`${state}x`, key), null);
  assert.equal(verifyOAuthState(state, "other-encryption-key-123456"), null);

  assert.equal(verifyCronSecretHeader("Bearer cron-secret-1", ["cron-secret-1"]), true);
  assert.equal(verifyCronSecretHeader("Bearer cron-secret-2", ["cron-secret-1", "cron-secret-2"]), true);
  assert.equal(verifyCronSecretHeader("Bearer wrong", ["cron-secret-1"]), false);
  assert.equal(verifyCronSecretHeader(null, ["cron-secret-1"]), false);
  assert.equal(verifyCronSecretHeader("Bearer anything", [undefined, ""]), false);
});

test("backup table whitelist rejects unknown or injected table identifiers", () => {
  assert.ok(BACKUP_TABLE_CATALOG.length >= 30);
  assert.ok(DEFAULT_BACKUP_TABLES.includes("clients"));
  assert.ok(DEFAULT_BACKUP_TABLES.includes("invoices"));
  assert.ok(DEFAULT_BACKUP_TABLES.includes("services"));

  const cleaned = sanitizeSelectedTables([
    " clients ",
    "clients",
    "invoices; DROP TABLE users;--",
    "pg_shadow",
    "auth.users",
    123,
    "services",
  ]);
  assert.deepEqual(cleaned, ["clients", "services"]);
});

test("security hardening: CSP/COOP without X-Frame-Options, chat rate limit, and pixel sanitizer", () => {
  const serverSrc = fs.readFileSync(path.resolve("src/server.ts"), "utf8");
  assert.ok(serverSrc.includes("Content-Security-Policy"));
  assert.ok(serverSrc.includes("Cross-Origin-Opener-Policy"));
  assert.equal(serverSrc.includes('"X-Frame-Options"'), false);
  assert.equal(serverSrc.includes("'X-Frame-Options'"), false);

  const chatSrc = fs.readFileSync(path.resolve("src/routes/api/chat.ts"), "utf8");
  assert.ok(chatSrc.includes("429"), "chat endpoint must rate-limit with HTTP 429");
  assert.equal(chatSrc.includes("presence in the United Kingdom"), false);

  const pixelSrc = fs.readFileSync(path.resolve("src/components/site/TrackingPixels.tsx"), "utf8");
  assert.ok(pixelSrc.includes("sanitizePixelElement"));
  assert.ok(pixelSrc.includes('startsWith("on")'));
  assert.ok(pixelSrc.includes('startsWith("javascript:")'));
});

test("nightly 12 AM PKT backup module, cron schedules, and admin UI are wired securely", () => {
  const vercel = JSON.parse(fs.readFileSync(path.resolve("vercel.json"), "utf8"));
  assert.ok(Array.isArray(vercel.crons));
  assert.ok(
    vercel.crons.some((c) => c.path === "/api/cron/backup" && c.schedule === "0 19 * * *"),
    "vercel.json must schedule /api/cron/backup at 0 19 * * * (12:00 AM PKT)",
  );

  const workflow = fs.readFileSync(path.resolve(".github/workflows/nightly-backup.yml"), "utf8");
  assert.ok(workflow.includes("0 19 * * *"));
  assert.ok(workflow.includes("CRON_SECRET"));

  const sql = fs.readFileSync(path.resolve("supabase/backup-module.sql"), "utf8");
  assert.ok(sql.includes("backup_settings"));
  assert.ok(sql.includes("backup_logs"));
  assert.ok(sql.includes("has_role(auth.uid(), 'admin')"));

  const configApi = fs.readFileSync(path.resolve("src/routes/api/backups/config.ts"), "utf8");
  assert.ok(configApi.includes("stripSecretFromSettings"));
  assert.ok(configApi.includes("authorizeAdminBearer"));

  const navSrc = fs.readFileSync(path.resolve("src/lib/admin-nav.ts"), "utf8");
  assert.ok(navSrc.includes("/admin/backups"));
  assert.ok(fs.existsSync(path.resolve("src/routes/_authenticated/admin.backups.tsx")));

  const envEx = fs.readFileSync(path.resolve(".env.example"), "utf8");
  for (const key of ["BACKUP_ENCRYPTION_KEY=", "CRON_SECRET=", "GOOGLE_DRIVE_REDIRECT_URI="]) {
    assert.ok(envEx.includes(key), `.env.example missing ${key}`);
  }
});

test("all 15 canonical services have unique slugs, local WebP assets, proper pillars, and complete SQL", () => {
  assert.equal(SERVICE_CATALOG.length, 15);
  const slugs = new Set(SERVICE_CATALOG.map((s) => s.slug));
  assert.equal(slugs.size, 15);
  for (const required of ["shopify-development", "wordpress-development", "ecommerce-development", "crm-erp"]) {
    assert.ok(slugs.has(required), `Missing required standalone service ${required}`);
  }
  const emailSvc = SERVICE_CATALOG.find((s) => s.slug === "email-marketing");
  assert.equal(emailSvc?.category, "get-customers", "email-marketing must live under get-customers pillar");
  const webSvc = SERVICE_CATALOG.find((s) => s.slug === "web-development");
  assert.equal(webSvc?.category, "increase-sales", "web-development must live under increase-sales pillar");
  for (const s of SERVICE_CATALOG) {
    assert.ok(s.image.startsWith("/portfolio/"), `Service ${s.slug} must use local /portfolio image`);
    assert.ok(fs.existsSync(path.join("public", s.image)), `Missing asset public${s.image}`);
    assert.ok(s.deliverables.length >= 4, `Service ${s.slug} should include at least 4 deliverable points`);
    assert.ok(s.process.length >= 3, `Service ${s.slug} should include process steps`);
    assert.ok(s.pricing.length >= 3, `Service ${s.slug} should include pricing tiers`);
    assert.ok(s.faqs.length >= 3, `Service ${s.slug} should include FAQs`);
  }
  assert.equal(resolveServiceSlug("performance-marketing"), "paid-advertising");
  assert.equal(resolveServiceSlug("seo-analytics"), "seo");
  assert.equal(resolveServiceSlug("crm-erp-development"), "crm-erp");
  assert.ok(Object.keys(LEGACY_SERVICE_SLUG_ALIASES).length >= 3);

  const newSvcSql = fs.readFileSync(path.resolve("supabase/services-shopify-wordpress-ecommerce-crm.sql"), "utf8");
  for (const slug of ["'shopify-development'", "'wordpress-development'", "'ecommerce-development'", "'crm-erp'"]) {
    assert.ok(newSvcSql.includes(slug), `New services SQL missing ${slug}`);
  }
  assert.ok(newSvcSql.includes("ON CONFLICT (slug) DO UPDATE"));
});

test("admin dual-2FA crypto: RFC 6238 TOTP, replay protection, Email OTP, IP mask, and step-up binding", () => {
  assert.equal(ADMIN_TRUST_DURATION_MS, 30 * 24 * 60 * 60 * 1000, "Trust window must be strictly 30 days");

  const secret = generateTotpSecretBase32();
  const uri = buildOtpAuthUri("aymo.digital2801@gmail.com", secret);
  assert.ok(uri.startsWith("otpauth://totp/"));
  assert.ok(uri.includes(secret));

  const nowMs = Date.now();
  const step = currentTotpStep(nowMs);
  const code = computeTotpAtStep(secret, step);
  assert.match(code, /^\d{6}$/);

  const matched = verifyTotpCode(secret, code, { nowMs });
  assert.equal(matched, step);
  // Replay protection rejects reuse of the same or earlier time step
  assert.equal(verifyTotpCode(secret, code, { nowMs, lastUsedStep: step }), null);
  assert.equal(verifyTotpCode(secret, "000000", { nowMs: nowMs + 999999 }), null);

  // Email OTP hashing & constant-time check
  const serverKey = "test-admin-security-secret-32chars!";
  const otp = generateEmailOtpCode();
  assert.match(otp, /^\d{6}$/);
  const otpHash = hashEmailOtp(otp, "user-1:login:ch-1", serverKey);
  assert.equal(verifyEmailOtpHash(otp, "user-1:login:ch-1", otpHash, serverKey), true);
  assert.equal(verifyEmailOtpHash(otp, "user-2:login:ch-1", otpHash, serverKey), false);
  assert.equal(verifyEmailOtpHash("123456", "user-1:login:ch-1", otpHash, serverKey), false);

  // IP masking & UA summary
  assert.equal(maskIpAddress("103.244.178.22"), "103.244.***.***");
  assert.equal(summarizeUserAgent("Mozilla/5.0 (Windows NT 10.0) Chrome/120.0"), "Chrome on Windows");

  // Step-up token binding (userId + action + ipHash + expiry)
  const stepToken = signStepUpToken(
    { userId: "admin-1", action: "tracking_pixels", ipHash: "ip-hash-a" },
    serverKey,
  );
  assert.equal(
    verifyStepUpToken(stepToken, { userId: "admin-1", action: "tracking_pixels", ipHash: "ip-hash-a" }, serverKey),
    true,
  );
  assert.equal(
    verifyStepUpToken(stepToken, { userId: "admin-1", action: "backup_config", ipHash: "ip-hash-a" }, serverKey),
    false,
  );
  assert.equal(
    verifyStepUpToken(stepToken, { userId: "admin-1", action: "tracking_pixels", ipHash: "ip-hash-b" }, serverKey),
    false,
  );
  assert.equal(
    verifyStepUpToken(stepToken, { userId: "admin-2", action: "tracking_pixels", ipHash: "ip-hash-a" }, serverKey),
    false,
  );
});

test("admin dual-2FA wiring protects admin shell, pixels, backups, roles, and site settings", () => {
  const sql = fs.readFileSync(path.resolve("supabase/admin-security.sql"), "utf8");
  for (const t of ["admin_security_config", "admin_trusted_devices", "admin_otp_challenges", "admin_security_logs"]) {
    assert.ok(sql.includes(t), `admin-security.sql missing table ${t}`);
  }
  assert.ok(sql.includes("has_role(auth.uid(), 'admin')"));

  assert.ok(fs.readFileSync(path.resolve("src/routes/_authenticated/admin.tsx"), "utf8").includes("AdminSecurityProvider"));
  assert.ok(fs.readFileSync(path.resolve("src/routes/_authenticated/admin.pixels.tsx"), "utf8").includes("requestStepUp"));
  assert.ok(fs.readFileSync(path.resolve("src/routes/_authenticated/admin.settings.tsx"), "utf8").includes("requestStepUp"));
  assert.ok(fs.readFileSync(path.resolve("src/routes/_authenticated/admin.roles.tsx"), "utf8").includes("requestStepUp"));
  assert.ok(fs.readFileSync(path.resolve("src/routes/_authenticated/admin.backups.tsx"), "utf8").includes("x-admin-stepup"));
  assert.ok(fs.readFileSync(path.resolve("src/routes/api/backups/config.ts"), "utf8").includes("enforceStepUpIfEnrolled"));
  assert.ok(fs.readFileSync(path.resolve("src/lib/admin-nav.ts"), "utf8").includes("/admin/security"));
  assert.ok(fs.existsSync(path.resolve("src/routes/_authenticated/admin.security.tsx")));
});

test("API vault, WhatsApp/Email automation, 17-platform pixels hub, command palette, and portal DB upgrades", () => {
  assert.equal(normalizeWhatsAppNumber("0300-1234567", "92"), "923001234567");
  assert.equal(normalizeWhatsAppNumber("+44 7700 900077", "92"), "447700900077");
  assert.equal(normalizeWhatsAppNumber("923001234567", "92"), "923001234567");
  assert.equal(maskSecretHint("re_1234567890abcdef", true), "••••••cdef");
  assert.equal(maskSecretHint("short", true), "••••••");
  assert.equal(maskSecretHint("no-reply@aymo.digital", false), "no-reply@aymo.digital");

  assert.ok(INTEGRATION_FIELD_CATALOG.length >= 7);
  for (const field of INTEGRATION_FIELD_CATALOG) {
    assert.ok(field.guideSteps.length >= 1, `Missing setup guide for ${field.key}`);
    if (field.guideUrl) {
      assert.ok(field.guideUrl.startsWith("https://"), `Invalid guide URL for ${field.key}`);
    }
  }

  assert.equal(PLATFORM_PIXEL_CATALOG.length, 17);
  const trackingSrc = fs.readFileSync(path.resolve("src/components/site/TrackingPixels.tsx"), "utf8");
  assert.ok(trackingSrc.includes("safePixelId"));
  assert.ok(trackingSrc.includes("x_pixel"));
  assert.ok(trackingSrc.includes("microsoft_clarity"));
  assert.ok(trackingSrc.includes("yandex_verification"));

  const sql = fs.readFileSync(path.resolve("supabase/platform-upgrades.sql"), "utf8");
  for (const t of ["integration_credentials", "automation_logs", "client_contracts", "client_change_requests"]) {
    assert.ok(sql.includes(t), `platform-upgrades.sql missing table ${t}`);
  }
  assert.ok(sql.includes("using (false)"), "integration_credentials must deny direct client reads");

  assert.ok(fs.existsSync(path.resolve("src/routes/_authenticated/admin.integrations.tsx")));
  assert.ok(fs.existsSync(path.resolve("src/routes/api/integrations/config.ts")));
  assert.ok(fs.existsSync(path.resolve("src/routes/api/automations/notify.ts")));
  assert.ok(fs.readFileSync(path.resolve("src/routes/_authenticated/admin.tsx"), "utf8").includes("AdminCommandPalette"));
  assert.ok(fs.readFileSync(path.resolve("src/lib/admin-nav.ts"), "utf8").includes("/admin/integrations"));
  assert.ok(fs.readFileSync(path.resolve("src/routes/clients.documents.tsx"), "utf8").includes("client_contracts"));
  assert.ok(fs.readFileSync(path.resolve("src/routes/clients.projects.tsx"), "utf8").includes("client_change_requests"));
  assert.ok(fs.readFileSync(path.resolve("src/routes/_authenticated/admin.portal.$clientId.tsx"), "utf8").includes("/api/automations/notify"));
});

test("master supabase/aymo.sql, DB error classifier, auto-refreshing admin fetch, and honest banners", () => {
  assert.equal(classifyDbError(""), "none");
  assert.equal(classifyDbError("Missing SUPABASE_SERVICE_ROLE_KEY"), "db_unconfigured");
  assert.equal(classifyDbError("Invalid API key"), "auth_key_error");
  assert.equal(classifyDbError("JWT expired"), "auth_key_error");
  assert.equal(classifyDbError("permission denied for table backup_settings"), "permission_denied");
  assert.equal(classifyDbError("Could not find the table 'public.site_settings' in the schema cache"), "migration_pending");
  assert.equal(classifyDbError("relation \"public.admin_security_config\" does not exist"), "migration_pending");
  assert.equal(classifyDbError("some unexpected timeout"), "db_error");

  const aymoSql = fs.readFileSync(path.resolve("supabase/aymo.sql"), "utf8");
  for (const required of [
    "public.site_settings",
    "public.admin_security_config",
    "public.admin_trusted_devices",
    "public.admin_otp_challenges",
    "public.admin_security_logs",
    "public.backup_settings",
    "public.backup_logs",
    "public.integration_credentials",
    "public.automation_logs",
    "public.client_contracts",
    "public.client_change_requests",
    "public.tracking_pixels",
    "public.my_assigned_projects()",
    "public.brand_settings",
    "public.seo_metadata",
    "public.audit_logs",
    "'admin'::public.app_role",
    "TO service_role",
    "NOTIFY pgrst, 'reload schema';",
  ]) {
    assert.ok(aymoSql.includes(required), `supabase/aymo.sql missing: ${required}`);
  }

  const fetchHelper = fs.readFileSync(path.resolve("src/lib/admin-auth-fetch.ts"), "utf8");
  assert.ok(fetchHelper.includes("refreshSession"), "adminAuthedFetch must refresh expiring tokens");
  assert.ok(fetchHelper.includes("first.status !== 401"), "adminAuthedFetch must retry once on 401");

  const secProvider = fs.readFileSync(path.resolve("src/components/admin/AdminSecurityProvider.tsx"), "utf8");
  assert.ok(secProvider.includes("Your SQL tables are NOT the problem"));
  assert.ok(secProvider.includes("adminAuthedFetch"));

  const backupsPage = fs.readFileSync(path.resolve("src/routes/_authenticated/admin.backups.tsx"), "utf8");
  assert.ok(backupsPage.includes("dbIssue === \"migration_pending\""));
  assert.ok(backupsPage.includes("adminAuthedFetch"));

  const integrationsPage = fs.readFileSync(path.resolve("src/routes/_authenticated/admin.integrations.tsx"), "utf8");
  assert.ok(integrationsPage.includes("dbIssue === \"migration_pending\""));
  assert.ok(integrationsPage.includes("adminAuthedFetch"));
});

test("supabase/aymo-migration.sql is PG15/16 compatible, lexically valid, and has zero bare verified identifiers", () => {
  const migSql = fs.readFileSync(path.resolve("supabase/aymo-migration.sql"), "utf8");

  for (const part of [
    "PART 1:",
    "PART 2:",
    "PART 3:",
    "PART 4:",
    "PART 5:",
    "PART 6:",
    "PART 7:",
    "CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;",
    "public.has_role(auth.uid(), 'admin'::public.app_role)",
    "NOTIFY pgrst, 'reload schema';",
  ]) {
    assert.ok(migSql.includes(part), `aymo-migration.sql missing: ${part}`);
  }

  // No active PG17-only syntax
  const activeLines = migSql.split("\n").filter((l) => !l.trimStart().startsWith("--"));
  assert.equal(
    activeLines.some((l) => /\bSET\s+transaction_timeout\b/i.test(l)),
    false,
    "active SET transaction_timeout breaks PG15/16",
  );
  assert.equal(
    activeLines.some((l) => /^GRANT\b.*\bMAINTAIN\b/i.test(l.trim())),
    false,
    "active GRANT MAINTAIN breaks PG15/16",
  );

  // Lexer check: balanced quotes/dollar-quotes and zero bare `verified` identifiers
  let i = 0;
  let bareVerified = 0;
  const n = migSql.length;
  while (i < n) {
    const ch = migSql[i];
    const nx = migSql[i + 1];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (ch === "-" && nx === "-") {
      while (i < n && migSql[i] !== "\n") i++;
      continue;
    }
    if (ch === "'" || ((ch === "E" || ch === "e") && nx === "'")) {
      const isE = ch !== "'";
      i += isE ? 2 : 1;
      let closed = false;
      while (i < n) {
        if (isE && migSql[i] === "\\") {
          i += 2;
          continue;
        }
        if (migSql[i] === "'" && migSql[i + 1] === "'") {
          i += 2;
          continue;
        }
        if (migSql[i] === "'") {
          i++;
          closed = true;
          break;
        }
        i++;
      }
      assert.ok(closed, "unclosed single-quoted string in aymo-migration.sql");
      continue;
    }
    if (ch === '"') {
      i++;
      let closed = false;
      while (i < n) {
        if (migSql[i] === '"' && migSql[i + 1] === '"') {
          i += 2;
          continue;
        }
        if (migSql[i] === '"') {
          i++;
          closed = true;
          break;
        }
        i++;
      }
      assert.ok(closed, "unclosed double-quoted identifier in aymo-migration.sql");
      continue;
    }
    if (ch === "$") {
      const m = migSql.slice(i).match(/^\$[A-Za-z_][A-Za-z0-9_]*\$|^\$\$/);
      if (m) {
        const tag = m[0];
        i += tag.length;
        const end = migSql.indexOf(tag, i);
        assert.ok(end !== -1, `unclosed dollar-quote ${tag} in aymo-migration.sql`);
        i = end + tag.length;
        continue;
      }
    }
    if (/[A-Za-z_]/.test(ch)) {
      const start = i;
      while (i < n && /[A-Za-z0-9_$]/.test(migSql[i])) i++;
      if (migSql.slice(start, i).toLowerCase() === "verified") bareVerified++;
      continue;
    }
    i++;
  }
  assert.equal(bareVerified, 0, "aymo-migration.sql must not contain bare unquoted `verified` identifier");

  // All 13 complete services remain present in PART 6
  const uniqueSvcs = new Set(migSql.match(/'50000000-0000-4000-8000-0000000000(0[1-9]|1[0-3])'/g) || []);
  assert.equal(uniqueSvcs.size, 13, "all 13 services must be present in aymo-migration.sql");

  // full-setup.sql must also omit PG17-only MAINTAIN
  const fullSql = fs.readFileSync(path.resolve("supabase/full-setup.sql"), "utf8");
  assert.equal(
    fullSql.split("\n").some((l) => !l.trimStart().startsWith("--") && /^GRANT\b.*\bMAINTAIN\b/i.test(l.trim())),
    false,
    "full-setup.sql must not grant PG17-only MAINTAIN privilege",
  );
});

test("server-env accepts SUPABASE_SECRET_KEY and legacy SUPABASE_SERVICE_ROLE_KEY and flags malformed keys", () => {
  assert.equal(classifyDbError("Missing SUPABASE_SECRET_KEY"), "db_unconfigured");
  assert.equal(
    classifyDbError("SUPABASE_SECRET_KEY contains a placeholder prefix, quote, or whitespace."),
    "db_unconfigured",
  );

  // New Supabase opaque secret key
  const newEnv = {
    SUPABASE_URL: "https://example.supabase.co",
    SUPABASE_SECRET_KEY: "sb_secret_test_only_1234567890",
  };
  assert.equal(getSupabaseServerUrl(newEnv), "https://example.supabase.co");
  assert.equal(getSupabaseServerKey(newEnv), "sb_secret_test_only_1234567890");
  assert.equal(isSupabaseServerReady(newEnv), true);
  assert.equal(getSupabaseServerConfigIssue(newEnv), null);

  // Legacy service role key still works and falls back to VITE_SUPABASE_URL
  const legacyEnv = {
    VITE_SUPABASE_URL: "https://example.supabase.co",
    SUPABASE_SERVICE_ROLE_KEY: "legacy_test_jwt_value",
  };
  assert.equal(getSupabaseServerUrl(legacyEnv), "https://example.supabase.co");
  assert.equal(getSupabaseServerKey(legacyEnv), "legacy_test_jwt_value");
  assert.equal(getSupabaseServerConfigIssue(legacyEnv), null);

  // Missing both keys
  assert.equal(isSupabaseServerReady({ SUPABASE_URL: "https://example.supabase.co" }), false);
  assert.ok(getSupabaseServerConfigIssue({ SUPABASE_URL: "https://example.supabase.co" })?.includes("SUPABASE_SECRET_KEY"));

  // Malformed key with placeholder prefix or quote is flagged without leaking the value
  const badKeyEnv = {
    SUPABASE_URL: "https://example.supabase.co",
    SUPABASE_SECRET_KEY: 'sb_secret_your_actual_key"sb_secret_fake_value',
  };
  const issue = getSupabaseServerConfigIssue(badKeyEnv);
  assert.ok(issue && issue.includes("placeholder prefix"));
  assert.equal(issue.includes("sb_secret_fake_value"), false);
});

test("meta pixel enforces Pixel ID 1173663635364748, zero-value guard, and internal portal exclusion", () => {
  assert.equal(DEFAULT_META_PIXEL_ID, "1173663635364748");
  assert.equal(isValidMetaPixelId("1173663635364748"), true);
  assert.equal(isValidMetaPixelId("abc"), false);
  assert.equal(sanitizeEventValue(0), undefined);
  assert.equal(sanitizeEventValue("0"), undefined);
  assert.equal(sanitizeEventValue(-50), undefined);
  assert.equal(sanitizeEventValue(Number.NaN), undefined);
  assert.equal(sanitizeEventValue(""), undefined);
  assert.equal(sanitizeEventValue("1500.5"), 1500.5);

  // Zero-value and orphan currency MUST be stripped before firing to Meta
  assert.deepEqual(
    cleanMetaPayload({ content_name: "Web Dev", value: 0, currency: "PKR", empty: "" }),
    { content_name: "Web Dev" },
  );
  assert.deepEqual(
    cleanMetaPayload({ content_name: "Web Dev", currency: "USD" }),
    { content_name: "Web Dev" },
  );
  assert.deepEqual(
    cleanMetaPayload({ content_name: "Web Dev", value: 250, currency: "usd" }),
    { content_name: "Web Dev", value: 250, currency: "USD" },
  );

  // Internal portal paths must never pollute ad pixel data
  assert.equal(isInternalTrackingPath("/admin"), true);
  assert.equal(isInternalTrackingPath("/admin/security"), true);
  assert.equal(isInternalTrackingPath("/clients/dashboard"), true);
  assert.equal(isInternalTrackingPath("/staff/tasks"), true);
  assert.equal(isInternalTrackingPath("/services/web-development"), false);
  assert.equal(isInternalTrackingPath("/"), false);

  const rootSrc = fs.readFileSync(path.resolve("src/routes/__root.tsx"), "utf8");
  assert.ok(rootSrc.includes("<MetaPixel />"));
  assert.ok(rootSrc.includes("<TrackingPixels />"));
});

test("admin passkey migration, dynamic-IP-safe 30-day trust, and WebAuthn routes are wired", () => {
  const sql = fs.readFileSync(path.resolve("supabase/admin-passkeys.sql"), "utf8");
  assert.ok(sql.includes("public.admin_passkeys"));
  assert.ok(sql.includes("public.admin_passkey_challenges"));
  assert.ok(sql.includes("has_role(auth.uid(), 'admin')"));
  assert.ok(fs.existsSync(path.resolve("src/routes/api/admin-security/passkeys.ts")));
  assert.ok(fs.existsSync(path.resolve("src/lib/admin-passkey.server.ts")));
  assert.ok(fs.existsSync(path.resolve("src/lib/passkey-client.ts")));
  assert.ok(
    fs.readFileSync(path.resolve("src/components/admin/AdminSecurityProvider.tsx"), "utf8").includes("approveLoginWithPasskey"),
  );
  assert.ok(
    fs.readFileSync(path.resolve("src/routes/api/admin-security/status.ts"), "utf8").includes('rawDevices.filter((d) => d["device_hash"] === device.deviceHash)'),
  );
  assert.ok(ADMIN_TRUST_DURATION_MS === 30 * 24 * 60 * 60 * 1000);
});

test("dynamic SSR pixels engine extracts pasted tags, validates IDs, and builds safe head/body artifacts", () => {
  assert.equal(
    extractCleanPixelValue(
      "google_site_verification",
      '<meta name="google-site-verification" content="abc123_XYZ-token" />',
    ),
    "abc123_XYZ-token",
  );
  assert.equal(
    extractCleanPixelValue(
      "google_tag_manager",
      "<script>(function(w,d,s,l,i){})(window,document,'script','dataLayer','GTM-AB12CD3');</script>",
    ),
    "GTM-AB12CD3",
  );
  assert.equal(
    extractCleanPixelValue("google_analytics", "https://www.googletagmanager.com/gtag/js?id=G-ABC1234567"),
    "G-ABC1234567",
  );
  assert.equal(
    extractCleanPixelValue("meta_pixel", "fbq('init', '1173663635364748');"),
    "1173663635364748",
  );
  assert.equal(
    extractCleanPixelValue("bing_site_verification", "<meta name='msvalidate.01' content='BING999' />"),
    "BING999",
  );

  assert.equal(validatePixelValue("google_tag_manager", "GTM-AB12CD3"), null);
  assert.ok(validatePixelValue("google_tag_manager", "invalid"));
  assert.equal(validatePixelValue("google_analytics", "G-ABC1234567"), null);
  assert.equal(validatePixelValue("google_ads", "AW-123456789"), null);
  assert.equal(validatePixelValue("meta_pixel", "1173663635364748"), null);
  assert.ok(validatePixelValue("meta_pixel", "123"));

  const artifacts = buildSsrPixelArtifacts(
    [
      {
        id: "1",
        provider: "google_site_verification",
        pixel_id: null,
        verification_code: "gsc-live-token",
        head_code: null,
        body_code: null,
        enabled: true,
      },
      {
        id: "2",
        provider: "google_tag_manager",
        pixel_id: "GTM-TEST123",
        verification_code: null,
        head_code: null,
        body_code: null,
        enabled: true,
      },
      {
        id: "3",
        provider: "google_analytics",
        pixel_id: "G-TEST12345",
        verification_code: null,
        head_code: null,
        body_code: null,
        enabled: true,
      },
      {
        id: "4",
        provider: "google_ads",
        pixel_id: "AW-123456789",
        verification_code: null,
        head_code: null,
        body_code: null,
        enabled: true,
      },
      {
        id: "5",
        provider: "meta_pixel",
        pixel_id: "1173663635364748",
        verification_code: null,
        head_code: null,
        body_code: null,
        enabled: true,
      },
    ],
    "1173663635364748",
  );

  assert.deepEqual(artifacts.metaTags, [
    { name: "google-site-verification", content: "gsc-live-token", provider: "google_site_verification" },
  ]);
  assert.deepEqual(artifacts.gtmNoscriptIds, ["GTM-TEST123"]);
  assert.deepEqual(artifacts.metaNoscriptIds, ["1173663635364748"]);
  // Exactly one gtag/js script per distinct primary ID and one base init
  assert.equal(artifacts.inlineScripts.filter((s) => s.includes("gtag('js'")).length, 1);
  assert.ok(artifacts.inlineScripts.some((s) => s.includes("GTM-TEST123")));
  assert.ok(artifacts.inlineScripts.some((s) => s.includes("eventID")));
  assert.equal(
    artifacts.inlineScripts.filter((s) => s.includes("fbq('init'")).length,
    1,
    "Primary Meta Pixel must not be initialized twice",
  );

  const rootSrc = fs.readFileSync(path.resolve("src/routes/__root.tsx"), "utf8");
  assert.ok(rootSrc.includes("fetchEnabledTrackingPixels"));
  assert.ok(rootSrc.includes("buildSsrPixelArtifacts"));
  assert.ok(rootSrc.includes("googletagmanager.com/ns.html"));
});

test("sitemap.xml uses W3C YYYY-MM-DD lastmod dates with zero human-readable blog dates", () => {
  const invSrc = fs.readFileSync(path.resolve("src/lib/seo-inventory.ts"), "utf8");
  assert.ok(invSrc.includes("export function toSitemapIsoDate"));
  assert.ok(invSrc.includes("toSitemapIsoDate(a.isoDate || a.date)"));
  assert.equal(invSrc.includes('lastModified: a.date || "2026-12-20"'), false);

  const sitemapSrc = fs.readFileSync(path.resolve("src/routes/sitemap[.]xml.ts"), "utf8");
  assert.ok(sitemapSrc.includes("toSitemapIsoDate(item.lastModified)"));

  // Ensure every blog article file declares a strict YYYY-MM-DD isoDate
  for (const file of [
    "src/lib/blog-data.ts",
    "src/lib/blog-phase1.ts",
    "src/lib/blog-phase2.ts",
    "src/lib/blog-phase3.ts",
    "src/lib/blog-phase4.ts",
    "src/lib/blog-phase5.ts",
  ]) {
    const src = fs.readFileSync(path.resolve(file), "utf8");
    const dateCount = (src.match(/^\s*date:\s*"/gm) || []).length;
    const isoMatches = [...src.matchAll(/^\s*isoDate:\s*"([^"]+)"/gm)].map((m) => m[1]);
    assert.equal(isoMatches.length, dateCount, `${file} must have isoDate for every article`);
    for (const d of isoMatches) {
      assert.match(d, /^\d{4}-\d{2}-\d{2}$/, `Invalid isoDate ${d} in ${file}`);
    }
  }
});

test("live analytics engine mounts VisitorTracker, parses mobile UAs, classifies WhatsApp/booking clicks, and aggregates live visitors", () => {
  const rootSrc = fs.readFileSync(path.resolve("src/routes/__root.tsx"), "utf8");
  assert.ok(rootSrc.includes("<VisitorTracker />"), "__root.tsx must mount <VisitorTracker />");

  assert.equal(isPrivateAnalyticsPath("/admin/analytics"), true);
  assert.equal(isPrivateAnalyticsPath("/clients/dashboard"), true);
  assert.equal(isPrivateAnalyticsPath("/contact"), false);

  const mobileUa = parseUserAgentInfo("Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1");
  assert.equal(mobileUa.device, "mobile");
  assert.equal(mobileUa.os, "iOS");
  assert.equal(mobileUa.browser, "Safari");
  assert.equal(mobileUa.isBot, false);

  const botUa = parseUserAgentInfo("Googlebot/2.1 (+http://www.google.com/bot.html)");
  assert.equal(botUa.isBot, true);

  assert.equal(classifyLinkClick("https://wa.me/923001234567?text=Hi")?.event, "whatsapp_click");
  assert.equal(classifyLinkClick("/contact?mode=booking", "https://aymo.digital")?.event, "booking_click");
  assert.equal(classifyLinkClick("/contact?mode=quote", "https://aymo.digital")?.event, "quote_click");
  assert.equal(classifyLinkClick("tel:+923001234567")?.event, "call_click");
  assert.equal(classifyLinkClick("mailto:hello@aymo.digital")?.event, "email_click");

  assert.equal(resolveTrafficSource("?fbclid=abc123", "", "aymo.digital").source, "facebook_ads");
  assert.equal(resolveTrafficSource("", "https://www.google.com/search?q=aymo", "aymo.digital").source, "google");

  const now = Date.now();
  const summary = buildAnalyticsSummary({
    days: 7,
    nowMs: now,
    liveRows: [
      {
        path: "/services/web-development",
        event: "whatsapp_click",
        session_id: "mob-1",
        meta: { device: "mobile", browser: "Safari", os: "iOS", source: "instagram", country: "PK" },
        created_at: new Date(now - 10_000).toISOString(),
        referrer: "",
      },
      {
        path: "/contact",
        event: "heartbeat",
        session_id: "desk-1",
        meta: { device: "desktop", browser: "Chrome", os: "Windows", source: "google" },
        created_at: new Date(now - 25_000).toISOString(),
        referrer: "",
      },
      {
        path: "/",
        event: "page_view",
        session_id: "old-1",
        meta: { device: "mobile", source: "direct" },
        created_at: new Date(now - 10 * 60_000).toISOString(),
        referrer: "",
      },
    ],
    periodRows: [
      {
        path: "/services/web-development",
        event: "page_view",
        session_id: "mob-1",
        meta: { device: "mobile", browser: "Safari", os: "iOS", source: "instagram", country: "PK" },
        created_at: new Date(now - 60_000).toISOString(),
        referrer: "",
      },
      {
        path: "/services/web-development",
        event: "whatsapp_click",
        session_id: "mob-1",
        meta: { device: "mobile", source: "instagram", placement: "floating_whatsapp" },
        created_at: new Date(now - 10_000).toISOString(),
        referrer: "",
      },
      {
        path: "/contact",
        event: "page_view",
        session_id: "desk-1",
        meta: { device: "desktop", source: "google", mode: "booking" },
        created_at: new Date(now - 30_000).toISOString(),
        referrer: "",
      },
      {
        path: "/contact",
        event: "booking_click",
        session_id: "desk-1",
        meta: { device: "desktop", source: "google" },
        created_at: new Date(now - 20_000).toISOString(),
        referrer: "",
      },
    ],
    leads: [],
    diagnostics: { serverKeyReady: true, eventsError: null, leadsErrors: [] },
  });

  assert.equal(summary.kpis.liveNow, 2);
  assert.equal(summary.kpis.liveMobile, 1);
  assert.equal(summary.kpis.liveDesktop, 1);
  assert.equal(summary.kpis.whatsappClicks, 1);
  assert.equal(summary.kpis.contactVisits, 1);
  assert.equal(summary.kpis.bookingClicks, 1);
  assert.equal(summary.pages[0]?.path, "/services/web-development");
  assert.equal(summary.pages[0]?.whatsappClicks, 1);
  assert.equal(summary.live.find((v) => v.sessionId === "mob-1")?.hasIntent, true);
});




