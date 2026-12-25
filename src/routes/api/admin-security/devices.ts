import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { authorizeAdminBearer } from "@/lib/backup.server";
import {
  enforceStepUpIfEnrolled,
  getAdminDb,
  logSecurityEvent,
  resolveDeviceIdentity,
} from "@/lib/admin-security.server";

const DevicesActionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("revoke_one"), deviceId: z.string().uuid() }),
  z.object({ action: z.literal("revoke_others") }),
]);

export const Route = createFileRoute("/api/admin-security/devices")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const auth = await authorizeAdminBearer(request);
        if (!auth.ok) {
          return Response.json({ ok: false, error: auth.error }, { status: auth.status });
        }

        const stepCheck = await enforceStepUpIfEnrolled(request, auth.userId, "security_settings");
        if (!stepCheck.ok) {
          return Response.json({ ok: false, error: stepCheck.error }, { status: stepCheck.status });
        }

        let body: unknown;
        try {
          body = await request.json();
        } catch {
          return Response.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
        }

        const parsed = DevicesActionSchema.safeParse(body);
        if (!parsed.success) {
          return Response.json({ ok: false, error: "Invalid device action" }, { status: 400 });
        }

        const db = await getAdminDb();
        const device = resolveDeviceIdentity(request);
        const nowIso = new Date().toISOString();

        if (parsed.data.action === "revoke_one") {
          const { error } = await db
            .from("admin_trusted_devices")
            .update({ revoked_at: nowIso })
            .eq("id", parsed.data.deviceId)
            .eq("user_id", auth.userId);
          if (error) {
            return Response.json({ ok: false, error: error.message }, { status: 500 });
          }
          await logSecurityEvent({
            userId: auth.userId,
            eventType: "device_revoked",
            status: "success",
            ipPreview: device.ipPreview,
            deviceLabel: device.deviceLabel,
            detail: `Revoked device ${parsed.data.deviceId.slice(0, 8)}`,
          });
          return Response.json({ ok: true });
        }

        const { data: rows } = await db
          .from("admin_trusted_devices")
          .select("id, device_hash, ip_hash")
          .eq("user_id", auth.userId)
          .is("revoked_at", null);

        const toRevoke = (Array.isArray(rows) ? rows : [])
          .filter((r) => !(r.device_hash === device.deviceHash && r.ip_hash === device.ipHash))
          .map((r) => String(r.id));

        if (toRevoke.length > 0) {
          await db
            .from("admin_trusted_devices")
            .update({ revoked_at: nowIso })
            .in("id", toRevoke)
            .eq("user_id", auth.userId);
        }

        await logSecurityEvent({
          userId: auth.userId,
          eventType: "devices_revoked_others",
          status: "success",
          ipPreview: device.ipPreview,
          deviceLabel: device.deviceLabel,
          detail: `Revoked ${toRevoke.length} other trusted device(s)`,
        });

        return Response.json({ ok: true, revokedCount: toRevoke.length });
      },
    },
  },
});
