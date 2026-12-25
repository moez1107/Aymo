import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { authorizeAdminBearer } from "@/lib/backup.server";
import { enforceStepUpIfEnrolled } from "@/lib/admin-security.server";
import {
  deleteIntegrationValue,
  getIntegrationsStatusList,
  loadRecentAutomationLogs,
  saveIntegrationValue,
  sendUnifiedEmail,
  sendWhatsAppMessage,
} from "@/lib/integrations.server";
import type { IntegrationFieldDef } from "@/lib/integrations-catalog";

const KeyEnum = z.enum([
  "RESEND_API_KEY",
  "EMAIL_FROM",
  "WHATSAPP_ACCESS_TOKEN",
  "WHATSAPP_PHONE_NUMBER_ID",
  "WHATSAPP_BUSINESS_ACCOUNT_ID",
  "WHATSAPP_ADMIN_NOTIFY_NUMBER",
  "WHATSAPP_DEFAULT_COUNTRY_CODE",
  "AUTO_NOTIFY_ENABLED",
]);

const PostSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("save"),
    key: KeyEnum,
    value: z.string().trim().min(1).max(2000),
  }),
  z.object({
    action: z.literal("delete"),
    key: KeyEnum,
  }),
  z.object({
    action: z.literal("test_email"),
    to: z.string().trim().email(),
  }),
  z.object({
    action: z.literal("test_whatsapp"),
    to: z.string().trim().min(8).max(24),
  }),
]);

export const Route = createFileRoute("/api/integrations/config")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const auth = await authorizeAdminBearer(request);
        if (!auth.ok) {
          return Response.json({ ok: false, error: auth.error }, { status: auth.status });
        }

        const [status, logs] = await Promise.all([
          getIntegrationsStatusList(),
          loadRecentAutomationLogs(30),
        ]);

        return Response.json(
          {
            ok: true,
            dbReady: status.dbReady,
            dbIssue: status.dbIssue,
            dbError: status.dbError,
            items: status.items,
            logs,
          },
          { headers: { "cache-control": "no-store" } },
        );
      },

      POST: async ({ request }) => {
        const auth = await authorizeAdminBearer(request);
        if (!auth.ok) {
          return Response.json({ ok: false, error: auth.error }, { status: auth.status });
        }

        let raw: unknown;
        try {
          raw = await request.json();
        } catch {
          return Response.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
        }

        const parsed = PostSchema.safeParse(raw);
        if (!parsed.success) {
          return Response.json({ ok: false, error: "Invalid integration request payload." }, { status: 400 });
        }

        if (parsed.data.action === "save" || parsed.data.action === "delete") {
          const stepCheck = await enforceStepUpIfEnrolled(request, auth.userId, "integrations_vault");
          if (!stepCheck.ok) {
            return Response.json({ ok: false, error: stepCheck.error }, { status: stepCheck.status });
          }

          if (parsed.data.action === "save") {
            const res = await saveIntegrationValue({
              key: parsed.data.key as IntegrationFieldDef["key"],
              value: parsed.data.value,
              userId: auth.userId,
            });
            return Response.json(res, { status: res.ok ? 200 : 500 });
          }

          const res = await deleteIntegrationValue(parsed.data.key as IntegrationFieldDef["key"]);
          return Response.json(res, { status: res.ok ? 200 : 500 });
        }

        if (parsed.data.action === "test_email") {
          const res = await sendUnifiedEmail({
            to: parsed.data.to,
            subject: "AYMO DIGITAL — Email Automation Test Passed",
            text: "Your Resend email integration is connected and delivering messages from AYMO DIGITAL.",
            html: `<div style="font-family:system-ui,-apple-system,sans-serif;max-width:480px;margin:0 auto;padding:24px;border:1px solid #e5e0d8;border-radius:16px;background:#faf8f5;color:#261a14;"><h2 style="margin:0 0 8px;">Email Integration Connected</h2><p style="margin:0;font-size:14px;line-height:1.6;">Your Resend API key is working inside AYMO DIGITAL. Client onboarding, kickoff updates, and Admin 2FA Email OTPs can now send automatically.</p></div>`,
            eventType: "test_email",
          });
          return Response.json(res, { status: res.ok ? 200 : 502 });
        }

        const res = await sendWhatsAppMessage({
          to: parsed.data.to,
          body: "AYMO DIGITAL — Your Meta WhatsApp Cloud API integration is connected! Automated client welcome & project kickoff alerts are ready.",
          eventType: "test_whatsapp",
        });
        return Response.json(res, { status: res.ok ? 200 : 502 });
      },
    },
  },
});
