import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import type {
  AuthenticationResponseJSON,
  RegistrationResponseJSON,
} from "@simplewebauthn/server";
import { authorizeAdminBearer } from "@/lib/backup.server";
import { getSecuritySecret, signStepUpToken, verifyStepUpToken } from "@/lib/admin-security-crypto.server";
import {
  buildDeviceCookieHeader,
  enforceStepUpIfEnrolled,
  findActiveTrustedDevice,
  getAdminDb,
  logSecurityEvent,
  resolveDeviceIdentity,
  STEP_UP_HEADER,
  trustCurrentDevice,
} from "@/lib/admin-security.server";
import {
  deleteUserPasskey,
  listUserPasskeys,
  startPasskeyAuthentication,
  startPasskeyRegistration,
  verifyAndSavePasskeyRegistration,
  verifyPasskeyAuthentication,
} from "@/lib/admin-passkey.server";

const ActionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("register_options") }),
  z.object({
    action: z.literal("register_verify"),
    challengeId: z.string().uuid(),
    deviceLabel: z.string().trim().max(80).optional().default(""),
    response: z.record(z.unknown()),
  }),
  z.object({
    action: z.literal("auth_options"),
    purpose: z.enum(["login", "step_up"]),
  }),
  z.object({
    action: z.literal("auth_verify"),
    purpose: z.enum(["login", "step_up"]),
    stepUpAction: z.string().trim().max(80).optional(),
    challengeId: z.string().uuid(),
    response: z.record(z.unknown()),
  }),
  z.object({
    action: z.literal("delete"),
    passkeyId: z.string().uuid(),
  }),
]);

async function canRegisterPasskey(request: Request, userId: string, deviceHash: string): Promise<boolean> {
  const db = await getAdminDb();
  const { data: cfg } = await db
    .from("admin_security_config")
    .select("totp_enabled")
    .eq("user_id", userId)
    .maybeSingle();

  // First-time setup (neither TOTP nor any passkey yet) is allowed directly
  const existing = await listUserPasskeys(userId);
  if (!cfg?.totp_enabled && existing.passkeys.length === 0) {
    return true;
  }

  // Already trusted device cookie can add another passkey (e.g. phone/laptop)
  const trusted = await findActiveTrustedDevice({ userId, deviceHash });
  if (trusted && !trusted.revokedAt && new Date(trusted.expiresAt).getTime() > Date.now()) {
    return true;
  }

  // Or a valid step-up token
  const token = request.headers.get(STEP_UP_HEADER);
  const { ipHash } = resolveDeviceIdentity(request);
  if (verifyStepUpToken(token, { userId, action: "security_settings", ipHash }, getSecuritySecret())) {
    return true;
  }

  return false;
}

export const Route = createFileRoute("/api/admin-security/passkeys")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const auth = await authorizeAdminBearer(request);
        if (!auth.ok) {
          return Response.json({ ok: false, error: auth.error }, { status: auth.status });
        }
        try {
          const result = await listUserPasskeys(auth.userId);
          return Response.json(
            { ok: true, ready: result.ready, passkeys: result.passkeys },
            { headers: { "cache-control": "no-store" } },
          );
        } catch (err) {
          return Response.json(
            { ok: false, error: err instanceof Error ? err.message : "Could not load passkeys." },
            { status: 500 },
          );
        }
      },

      POST: async ({ request }) => {
        const auth = await authorizeAdminBearer(request);
        if (!auth.ok) {
          return Response.json({ ok: false, error: auth.error }, { status: auth.status });
        }

        let body: unknown;
        try {
          body = await request.json();
        } catch {
          return Response.json({ ok: false, error: "Invalid JSON body." }, { status: 400 });
        }

        const parsed = ActionSchema.safeParse(body);
        if (!parsed.success) {
          return Response.json({ ok: false, error: "Invalid passkey request." }, { status: 400 });
        }

        const device = resolveDeviceIdentity(request);
        const data = parsed.data;

        try {
          if (data.action === "register_options") {
            const allowed = await canRegisterPasskey(request, auth.userId, device.deviceHash);
            if (!allowed) {
              return Response.json(
                { ok: false, error: "Verify your current device first before adding a new passkey." },
                { status: 403 },
              );
            }
            const res = await startPasskeyRegistration({
              request,
              userId: auth.userId,
              email: auth.email,
            });
            return Response.json(
              { ok: true, ...res },
              { headers: { "cache-control": "no-store" } },
            );
          }

          if (data.action === "register_verify") {
            const allowed = await canRegisterPasskey(request, auth.userId, device.deviceHash);
            if (!allowed) {
              return Response.json(
                { ok: false, error: "Verify your current device first before adding a new passkey." },
                { status: 403 },
              );
            }
            const res = await verifyAndSavePasskeyRegistration({
              request,
              userId: auth.userId,
              challengeId: data.challengeId,
              response: data.response as unknown as RegistrationResponseJSON,
              deviceLabel: data.deviceLabel || device.deviceLabel,
            });
            if (!res.ok) {
              return Response.json({ ok: false, error: res.error }, { status: res.status });
            }

            // Trust this device immediately after registering a verified passkey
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
              eventType: "passkey_registered",
              status: "success",
              ipPreview: device.ipPreview,
              deviceLabel: res.passkey.device_label,
              detail: `Device trusted for 30 days until ${expiresAt.slice(0, 10)}`,
            });

            return Response.json(
              { ok: true, passkey: res.passkey, trustExpiresAt: expiresAt },
              {
                headers: {
                  "set-cookie": buildDeviceCookieHeader(device.deviceId),
                  "cache-control": "no-store",
                },
              },
            );
          }

          if (data.action === "auth_options") {
            const res = await startPasskeyAuthentication({
              request,
              userId: auth.userId,
              purpose: data.purpose,
            });
            return Response.json(
              { ok: true, ...res },
              { headers: { "cache-control": "no-store" } },
            );
          }

          if (data.action === "auth_verify") {
            const res = await verifyPasskeyAuthentication({
              request,
              userId: auth.userId,
              purpose: data.purpose,
              challengeId: data.challengeId,
              response: data.response as unknown as AuthenticationResponseJSON,
            });
            if (!res.ok) {
              await logSecurityEvent({
                userId: auth.userId,
                eventType: `passkey_${data.purpose}`,
                status: "failed",
                ipPreview: device.ipPreview,
                deviceLabel: device.deviceLabel,
                detail: res.error,
              });
              return Response.json({ ok: false, error: res.error }, { status: res.status });
            }

            if (data.purpose === "login") {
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
                eventType: "passkey_login",
                status: "success",
                ipPreview: device.ipPreview,
                deviceLabel: res.deviceLabel,
                detail: `Trusted for 30 days until ${expiresAt.slice(0, 10)}`,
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

            const actionName = data.stepUpAction || "*";
            const stepUpToken = signStepUpToken(
              { userId: auth.userId, action: actionName, ipHash: device.ipHash },
              getSecuritySecret(),
            );

            await logSecurityEvent({
              userId: auth.userId,
              eventType: "passkey_step_up",
              status: "success",
              ipPreview: device.ipPreview,
              deviceLabel: res.deviceLabel,
              detail: `Action: ${actionName}`,
            });

            return Response.json(
              { ok: true, stepUpToken, action: actionName, expiresInSeconds: 300 },
              { headers: { "cache-control": "no-store" } },
            );
          }

          if (data.action === "delete") {
            const step = await enforceStepUpIfEnrolled(request, auth.userId, "security_settings");
            if (!step.ok) {
              return Response.json({ ok: false, error: step.error }, { status: step.status });
            }
            const deleted = await deleteUserPasskey(auth.userId, data.passkeyId);
            if (!deleted) {
              return Response.json({ ok: false, error: "Passkey not found." }, { status: 404 });
            }
            await logSecurityEvent({
              userId: auth.userId,
              eventType: "passkey_deleted",
              status: "info",
              ipPreview: device.ipPreview,
              deviceLabel: device.deviceLabel,
              detail: `Deleted passkey ${data.passkeyId.slice(0, 8)}`,
            });
            return Response.json({ ok: true }, { headers: { "cache-control": "no-store" } });
          }

          return Response.json({ ok: false, error: "Unknown action." }, { status: 400 });
        } catch (err) {
          return Response.json(
            { ok: false, error: err instanceof Error ? err.message : "Passkey operation failed." },
            { status: 400 },
          );
        }
      },
    },
  },
});
