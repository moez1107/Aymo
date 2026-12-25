import { createFileRoute } from "@tanstack/react-router";
import QRCode from "qrcode";
import { z } from "zod";
import { authorizeAdminBearer } from "@/lib/backup.server";
import { encryptSecret } from "@/lib/backup-crypto.server";
import {
  buildOtpAuthUri,
  generateTotpSecretBase32,
  getSecuritySecret,
} from "@/lib/admin-security-crypto.server";
import {
  buildDeviceCookieHeader,
  getAdminDb,
  logSecurityEvent,
  resolveDeviceIdentity,
  trustCurrentDevice,
  verifyDualFactorForUser,
} from "@/lib/admin-security.server";

const EnrollSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("init") }),
  z.object({
    action: z.literal("confirm"),
    totpCode: z.string().trim().min(6).max(8),
    emailCode: z.string().trim().min(6).max(8),
    challengeId: z.string().trim().min(10).max(80),
  }),
]);

export const Route = createFileRoute("/api/admin-security/enroll")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const auth = await authorizeAdminBearer(request);
        if (!auth.ok) {
          return Response.json({ ok: false, error: auth.error }, { status: auth.status });
        }

        let body: unknown;
        try {
          body = await request.json();
        } catch {
          return Response.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
        }

        const parsed = EnrollSchema.safeParse(body);
        if (!parsed.success) {
          return Response.json({ ok: false, error: "Invalid enrollment request" }, { status: 400 });
        }

        const device = resolveDeviceIdentity(request);
        const db = await getAdminDb();

        if (parsed.data.action === "init") {
          const { data: existing } = await db
            .from("admin_security_config")
            .select("totp_enabled")
            .eq("user_id", auth.userId)
            .maybeSingle();

          if (existing?.totp_enabled) {
            return Response.json(
              { ok: false, error: "Admin 2FA is already enabled on this account." },
              { status: 409 },
            );
          }

          const secretBase32 = generateTotpSecretBase32();
          const encPending = encryptSecret(secretBase32, getSecuritySecret());
          const otpAuthUri = buildOtpAuthUri(auth.email || "admin@aymo.digital", secretBase32);
          const qrDataUrl = await QRCode.toDataURL(otpAuthUri, {
            width: 240,
            margin: 1,
            color: { dark: "#261A14", light: "#FFFFFF" },
          });

          const { error: upsertErr } = await db.from("admin_security_config").upsert({
            user_id: auth.userId,
            email: auth.email,
            pending_totp_secret_enc: encPending,
            totp_enabled: false,
            updated_at: new Date().toISOString(),
          });

          if (upsertErr) {
            return Response.json({ ok: false, error: upsertErr.message }, { status: 500 });
          }

          return Response.json(
            {
              ok: true,
              qrDataUrl,
              manualKey: secretBase32,
              email: auth.email,
            },
            {
              headers: {
                "set-cookie": buildDeviceCookieHeader(device.deviceId),
                "cache-control": "no-store",
              },
            },
          );
        }

        // action === "confirm": verify BOTH Authenticator TOTP + Email OTP before activating 2FA
        const check = await verifyDualFactorForUser({
          userId: auth.userId,
          purpose: "enroll",
          totpCode: parsed.data.totpCode,
          emailCode: parsed.data.emailCode,
          challengeId: parsed.data.challengeId,
          usePendingSecret: true,
        });

        if (!check.ok) {
          await logSecurityEvent({
            userId: auth.userId,
            eventType: "2fa_enroll_verify",
            status: "failed",
            ipPreview: device.ipPreview,
            deviceLabel: device.deviceLabel,
            detail: check.error,
          });
          return Response.json({ ok: false, error: check.error }, { status: check.status });
        }

        const encActive = encryptSecret(check.secretBase32, getSecuritySecret());
        const nowIso = new Date().toISOString();
        const { error: saveErr } = await db
          .from("admin_security_config")
          .update({
            totp_secret_enc: encActive,
            pending_totp_secret_enc: null,
            totp_enabled: true,
            last_totp_step: check.matchedStep,
            enrolled_at: nowIso,
            updated_at: nowIso,
          })
          .eq("user_id", auth.userId);

        if (saveErr) {
          return Response.json({ ok: false, error: saveErr.message }, { status: 500 });
        }

        const expiresAt = await trustCurrentDevice({
          userId: auth.userId,
          deviceHash: device.deviceHash,
          ipHash: device.ipHash,
          ipPreview: device.ipPreview,
          deviceLabel: device.deviceLabel,
          userAgentShort: device.userAgentShort,
        });

        await logSecurityEvent({
          userId: auth.userId,
          eventType: "2fa_enrolled",
          status: "success",
          ipPreview: device.ipPreview,
          deviceLabel: device.deviceLabel,
          detail: "Google Authenticator + Email OTP activated",
        });

        return Response.json(
          { ok: true, enrolled: true, trusted: true, trustExpiresAt: expiresAt },
          {
            headers: {
              "set-cookie": buildDeviceCookieHeader(device.deviceId),
              "cache-control": "no-store",
            },
          },
        );
      },
    },
  },
});
