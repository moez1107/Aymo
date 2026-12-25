import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { authorizeAdminBearer } from "@/lib/backup.server";
import { getSecuritySecret, signStepUpToken } from "@/lib/admin-security-crypto.server";
import {
  buildDeviceCookieHeader,
  logSecurityEvent,
  resetStaleTotpWithEmailOtp,
  resolveDeviceIdentity,
  trustCurrentDevice,
  verifyDualFactorForUser,
} from "@/lib/admin-security.server";

const VerifySchema = z.object({
  purpose: z.enum(["login", "step_up"]),
  action: z.string().trim().max(80).optional(),
  totpCode: z.string().trim().max(8).optional().default(""),
  emailCode: z.string().trim().min(6).max(8),
  challengeId: z.string().trim().min(10).max(80),
  resetStaleTotp: z.boolean().optional(),
});

export const Route = createFileRoute("/api/admin-security/verify")({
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

        const parsed = VerifySchema.safeParse(body);
        if (!parsed.success) {
          return Response.json(
            { ok: false, error: "Enter your 6-digit Email OTP and Authenticator code." },
            { status: 400 },
          );
        }

        const device = resolveDeviceIdentity(request);

        // Safe recovery path ONLY when the stored TOTP secret cannot be decrypted
        // with the current ADMIN_SECURITY_SECRET AND the admin proves real Email OTP ownership.
        if (parsed.data.resetStaleTotp && parsed.data.purpose === "login") {
          const reset = await resetStaleTotpWithEmailOtp({
            userId: auth.userId,
            emailCode: parsed.data.emailCode,
            challengeId: parsed.data.challengeId,
          });
          if (!reset.ok) {
            await logSecurityEvent({
              userId: auth.userId,
              eventType: "stale_totp_reset",
              status: "failed",
              ipPreview: device.ipPreview,
              deviceLabel: device.deviceLabel,
              detail: reset.error,
            });
            return Response.json({ ok: false, error: reset.error }, { status: reset.status });
          }

          await logSecurityEvent({
            userId: auth.userId,
            eventType: "stale_totp_reset",
            status: "success",
            ipPreview: device.ipPreview,
            deviceLabel: device.deviceLabel,
            detail: "Cleared unreadable Authenticator secret after verified Email OTP",
          });

          return Response.json(
            { ok: true, resetRequired: true },
            { headers: { "cache-control": "no-store" } },
          );
        }

        if (parsed.data.totpCode.length < 6) {
          return Response.json(
            { ok: false, error: "Enter both 6-digit codes (Authenticator & Email OTP)." },
            { status: 400 },
          );
        }

        const check = await verifyDualFactorForUser({
          userId: auth.userId,
          purpose: parsed.data.purpose,
          totpCode: parsed.data.totpCode,
          emailCode: parsed.data.emailCode,
          challengeId: parsed.data.challengeId,
        });

        if (!check.ok) {
          await logSecurityEvent({
            userId: auth.userId,
            eventType: `dual_2fa:${parsed.data.purpose}`,
            status: "failed",
            ipPreview: device.ipPreview,
            deviceLabel: device.deviceLabel,
            detail: parsed.data.action ? `${parsed.data.action} — ${check.error}` : check.error,
          });
          return Response.json(
            {
              ok: false,
              error: check.error,
              canResetWithEmailOtp: Boolean(check.decryptError && parsed.data.purpose === "login"),
            },
            { status: check.status },
          );
        }

        if (parsed.data.purpose === "login") {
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
            eventType: "device_verified",
            status: "success",
            ipPreview: device.ipPreview,
            deviceLabel: device.deviceLabel,
            detail: `Trusted for 30d until ${expiresAt.slice(0, 10)}`,
          });

          return Response.json(
            { ok: true, trusted: true, trustExpiresAt: expiresAt },
            {
              headers: {
                "set-cookie": buildDeviceCookieHeader(device.deviceId),
                "cache-control": "no-store",
              },
            },
          );
        }

        const actionName = parsed.data.action || "*";
        const stepUpToken = signStepUpToken(
          { userId: auth.userId, action: actionName, ipHash: device.ipHash },
          getSecuritySecret(),
        );

        await logSecurityEvent({
          userId: auth.userId,
          eventType: "step_up_approved",
          status: "success",
          ipPreview: device.ipPreview,
          deviceLabel: device.deviceLabel,
          detail: `Action: ${actionName}`,
        });

        return Response.json(
          { ok: true, stepUpToken, action: actionName, expiresInSeconds: 300 },
          { headers: { "cache-control": "no-store" } },
        );
      },
    },
  },
});
