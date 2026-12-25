import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { authorizeAdminBearer } from "@/lib/backup.server";
import { triggerClientLifecycleNotification } from "@/lib/integrations.server";

const NotifySchema = z.object({
  clientId: z.string().uuid().optional().nullable(),
  clientName: z.string().trim().min(1).max(160),
  clientEmail: z.string().trim().email().optional().nullable(),
  clientPhone: z.string().trim().max(32).optional().nullable(),
  event: z.enum([
    "new_client",
    "project_started",
    "invoice_issued",
    "milestone_ready",
    "contract_signed",
  ]),
  projectTitle: z.string().trim().max(200).optional(),
  extraNote: z.string().trim().max(600).optional(),
});

export const Route = createFileRoute("/api/automations/notify")({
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

        const parsed = NotifySchema.safeParse(body);
        if (!parsed.success) {
          return Response.json({ ok: false, error: "Invalid notification payload" }, { status: 400 });
        }

        const results = await triggerClientLifecycleNotification(parsed.data);
        return Response.json({ ok: true, results });
      },
    },
  },
});
