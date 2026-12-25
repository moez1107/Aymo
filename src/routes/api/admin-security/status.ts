import { createFileRoute } from "@tanstack/react-router";
import { authorizeAdminBearer } from "@/lib/backup.server";
import { classifyDbError } from "@/lib/admin-auth-fetch";
import {
  buildDeviceCookieHeader,
  getAdminDb,
  getSecurityEnvStatus,
  resolveDeviceIdentity,
} from "@/lib/admin-security.server";
import { listUserPasskeys } from "@/lib/admin-passkey.server";

export const Route = createFileRoute("/api/admin-security/status")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const auth = await authorizeAdminBearer(request);
        if (!auth.ok) {
          return Response.json({ ok: false, error: auth.error }, { status: auth.status });
        }

        const env = getSecurityEnvStatus();
        const device = resolveDeviceIdentity(request);
        const headers: HeadersInit = device.isNewCookie
          ? { "set-cookie": buildDeviceCookieHeader(device.deviceId), "cache-control": "no-store" }
          : { "cache-control": "no-store" };

        if (!env.supabaseReady) {
          return Response.json(
            {
              ok: true,
              dbReady: false,
              dbIssue: "db_unconfigured",
              dbError: "Missing or invalid SUPABASE_URL / SUPABASE_SECRET_KEY (or SUPABASE_SERVICE_ROLE_KEY) on the server.",
              env,
              enrolled: false,
              trusted: false,
              reason: "db_unconfigured",
              passkeysReady: false,
              passkeys: [],
              passkeyCount: 0,
            },
            { headers },
          );
        }

        try {
          const db = await getAdminDb();
          const { data: cfg, error: cfgErr } = await db
            .from("admin_security_config")
            .select("user_id, email, totp_enabled, enrolled_at, updated_at")
            .eq("user_id", auth.userId)
            .maybeSingle();

          if (cfgErr) {
            const issue = classifyDbError(cfgErr.message);
            return Response.json(
              {
                ok: true,
                dbReady: false,
                dbIssue: issue,
                dbError: cfgErr.message,
                env,
                enrolled: false,
                trusted: false,
                reason: issue,
                passkeysReady: false,
                passkeys: [],
                passkeyCount: 0,
              },
              { headers },
            );
          }

          const [devicesRes, logsRes, passkeyRes] = await Promise.all([
            db
              .from("admin_trusted_devices")
              .select("id, device_hash, ip_hash, ip_preview, device_label, verified_at, last_seen_at, expires_at, revoked_at")
              .eq("user_id", auth.userId)
              .order("last_seen_at", { ascending: false })
              .limit(25),
            db
              .from("admin_security_logs")
              .select("id, event_type, status, ip_preview, device_label, detail, created_at")
              .eq("user_id", auth.userId)
              .order("created_at", { ascending: false })
              .limit(30),
            listUserPasskeys(auth.userId).catch(() => ({ ready: false, passkeys: [], raw: [] })),
          ]);

          const totpEnrolled = Boolean(cfg?.totp_enabled);
          const hasPasskey = passkeyRes.passkeys.length > 0;
          const enrolled = totpEnrolled || hasPasskey;

          const rawDevices: Record<string, unknown>[] = Array.isArray(devicesRes.data)
            ? devicesRes.data as Record<string, unknown>[]
            : [];
          const nowMs = Date.now();

          // Match trusted devices by device_hash (HttpOnly cookie) so dynamic ISP / mobile IP
          // changes never repeatedly kick the admin back to 2FA prompts.
          const sameDeviceRows = rawDevices.filter((d) => d["device_hash"] === device.deviceHash);
          let matchedRow: Record<string, unknown> | null = null;
          for (const d of sameDeviceRows) {
            if (!d["revoked_at"] && new Date(String(d["expires_at"] || "")).getTime() > nowMs) {
              matchedRow = d;
              break;
            }
          }
          if (!matchedRow && sameDeviceRows.length > 0) {
            matchedRow = sameDeviceRows[0] ?? null;
          }

          let trusted = false;
          let trustReason: "ok" | "not_enrolled" | "new_device_or_ip" | "expired_30d" | "revoked" =
            "new_device_or_ip";
          let trustExpiresAt: string | null = null;

          if (!enrolled) {
            trustReason = "not_enrolled";
          } else if (!matchedRow) {
            trustReason = "new_device_or_ip";
          } else if (matchedRow["revoked_at"]) {
            trustReason = "revoked";
          } else {
            const expMs = new Date(String(matchedRow["expires_at"] || "")).getTime();
            if (!Number.isFinite(expMs) || expMs <= nowMs) {
              trustReason = "expired_30d";
            } else {
              trusted = true;
              trustReason = "ok";
              trustExpiresAt = String(matchedRow["expires_at"]);
              // Refresh last_seen_at and latest masked IP preview asynchronously
              db.from("admin_trusted_devices")
                .update({
                  last_seen_at: new Date().toISOString(),
                  ip_preview: device.ipPreview,
                })
                .eq("id", matchedRow["id"])
                .then(() => {}, () => {});
            }
          }

          const safeDevices = rawDevices.map((d) => ({
            id: String(d["id"]),
            ip_preview: String(d["ip_preview"] || ""),
            device_label: String(d["device_label"] || "Unknown"),
            verified_at: String(d["verified_at"] || ""),
            last_seen_at: String(d["last_seen_at"] || ""),
            expires_at: String(d["expires_at"] || ""),
            revoked_at: d["revoked_at"] ? String(d["revoked_at"]) : null,
            is_current: d["device_hash"] === device.deviceHash,
            is_active: !d["revoked_at"] && new Date(String(d["expires_at"] || "")).getTime() > nowMs,
          }));

          return Response.json(
            {
              ok: true,
              dbReady: true,
              dbIssue: "none",
              env,
              email: auth.email,
              enrolled,
              totpEnrolled,
              enrolledAt: cfg?.enrolled_at ?? null,
              trusted,
              reason: trustReason,
              trustExpiresAt,
              currentDevice: {
                deviceLabel: device.deviceLabel,
                ipPreview: device.ipPreview,
              },
              passkeysReady: passkeyRes.ready,
              passkeys: passkeyRes.passkeys,
              passkeyCount: passkeyRes.passkeys.length,
              devices: safeDevices,
              logs: Array.isArray(logsRes.data) ? logsRes.data : [],
            },
            { headers },
          );
        } catch (err) {
          const message = err instanceof Error ? err.message : "Could not check admin security status";
          const issue = classifyDbError(message);
          return Response.json(
            {
              ok: true,
              dbReady: false,
              dbIssue: issue,
              dbError: message,
              env,
              enrolled: false,
              trusted: false,
              reason: issue,
              passkeysReady: false,
              passkeys: [],
              passkeyCount: 0,
            },
            { headers },
          );
        }
      },
    },
  },
});
