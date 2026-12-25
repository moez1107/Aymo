import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { authorizeAdminBearer } from "@/lib/backup.server";
import { issueEmailOtpChallenge, resolveDeviceIdentity } from "@/lib/admin-security.server";

const OtpRequestSchema = z.object({
  purpose: z.enum(["login", "enroll", "step_up"]),
});

export const Route = createFileRoute("/api/admin-security/otp")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const auth = await authorizeAdminBearer(request);
        if (!auth.ok) {
          return Response.json({ ok: false, error: auth.error }, { status: auth.status });
        }
        if (!auth.email) {
          return Response.json({ ok: false, error: "Admin email address is missing." }, { status: 400 });
        }

        let body: unknown = {};
        try {
          body = await request.json();
        } catch {
          body = {};
        }

        const parsed = OtpRequestSchema.safeParse(body);
        if (!parsed.success) {
          return Response.json({ ok: false, error: "Invalid OTP purpose." }, { status: 400 });
        }

        const device = resolveDeviceIdentity(request);
        const result = await issueEmailOtpChallenge({
          userId: auth.userId,
          email: auth.email,
          purpose: parsed.data.purpose,
          ipHash: device.ipHash,
          ipPreview: device.ipPreview,
          deviceLabel: device.deviceLabel,
        });

        if (!result.ok) {
          return Response.json({ ok: false, error: result.error }, { status: result.status });
        }

        const [localPart, domain] = auth.email.split("@");
        const maskedEmail =
          localPart && domain
            ? `${localPart.slice(0, 2)}${"*".repeat(Math.max(2, localPart.length - 2))}@${domain}`
            : auth.email;

        return Response.json({
          ok: true,
          challengeId: result.challengeId,
          expiresInSeconds: result.expiresInSeconds,
          maskedEmail,
        });
      },
    },
  },
});
