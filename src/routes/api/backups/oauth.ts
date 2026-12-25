import { createFileRoute } from "@tanstack/react-router";
import {
  encryptSecret,
  getBackupEncryptionKey,
  signOAuthState,
  verifyOAuthState,
} from "@/lib/backup-crypto.server";
import {
  authorizeAdminBearer,
  DRIVE_BACKUP_SCOPE,
  exchangeDriveCode,
  getAdminClient,
  resolveBackupRedirectUri,
} from "@/lib/backup.server";

function safeRedirect(origin: string, query: string): Response {
  const safeBase = /^https?:\/\/[^/]+$/.test(origin) ? origin : "https://aymo.digital";
  return Response.redirect(`${safeBase}/admin/backups?${query}`, 302);
}

export const Route = createFileRoute("/api/backups/oauth")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const action = url.searchParams.get("action");
        const encKey = getBackupEncryptionKey();

        // 1. Initiate OAuth (called via fetch with admin Bearer token)
        if (action === "start") {
          const auth = await authorizeAdminBearer(request);
          if (!auth.ok) {
            return Response.json({ ok: false, error: auth.error }, { status: auth.status });
          }
          const clientId = process.env["GOOGLE_CLIENT_ID"]?.trim();
          const clientSecret = process.env["GOOGLE_CLIENT_SECRET"]?.trim();
          if (!clientId || !clientSecret) {
            return Response.json(
              { ok: false, error: "Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in server environment variables first." },
              { status: 503 },
            );
          }
          if (!encKey) {
            return Response.json(
              { ok: false, error: "Set BACKUP_ENCRYPTION_KEY (16+ characters) in server environment variables first." },
              { status: 503 },
            );
          }

          const state = signOAuthState(
            { userId: auth.userId, redirectOrigin: url.origin },
            encKey,
          );
          const redirectUri = resolveBackupRedirectUri(request.url);
          const loginHint = url.searchParams.get("email")?.trim() || "";

          const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
          authUrl.searchParams.set("client_id", clientId);
          authUrl.searchParams.set("redirect_uri", redirectUri);
          authUrl.searchParams.set("response_type", "code");
          authUrl.searchParams.set("scope", DRIVE_BACKUP_SCOPE);
          authUrl.searchParams.set("access_type", "offline");
          authUrl.searchParams.set("prompt", "consent");
          authUrl.searchParams.set("state", state);
          if (loginHint && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(loginHint)) {
            authUrl.searchParams.set("login_hint", loginHint);
          }

          return Response.json({ ok: true, url: authUrl.toString(), redirectUri });
        }

        // 2. Google OAuth Callback
        const oauthError = url.searchParams.get("error");
        const code = url.searchParams.get("code");
        const state = url.searchParams.get("state");

        if (!encKey) {
          return safeRedirect(url.origin, "error=missing_encryption_key");
        }
        const verified = state ? verifyOAuthState(state, encKey) : null;
        if (!verified) {
          return safeRedirect(url.origin, "error=invalid_state");
        }
        if (oauthError) {
          return safeRedirect(verified.redirectOrigin, `error=${encodeURIComponent(oauthError)}`);
        }
        if (!code) {
          return safeRedirect(verified.redirectOrigin, "error=missing_code");
        }

        try {
          const redirectUri = resolveBackupRedirectUri(request.url);
          const tokens = await exchangeDriveCode(code, redirectUri);
          if (!tokens.refreshToken) {
            return safeRedirect(verified.redirectOrigin, "error=missing_refresh_token");
          }
          const encryptedRefresh = encryptSecret(tokens.refreshToken, encKey);
          const supabase = await getAdminClient();
          const { error } = await supabase.from("backup_settings").upsert({
            id: "default",
            google_connected: true,
            google_refresh_token_enc: encryptedRefresh,
            enabled: true,
            last_error: null,
            updated_at: new Date().toISOString(),
          });
          if (error) {
            return safeRedirect(verified.redirectOrigin, "error=db_save_failed");
          }
          return safeRedirect(verified.redirectOrigin, "connected=1");
        } catch (err) {
          const msg = err instanceof Error ? err.message : "oauth_failed";
          return safeRedirect(verified.redirectOrigin, `error=${encodeURIComponent(msg.slice(0, 120))}`);
        }
      },
    },
  },
});
