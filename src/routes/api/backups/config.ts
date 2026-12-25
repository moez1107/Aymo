import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import {
  authorizeAdminBearer,
  getAdminClient,
  getBackupEnvStatus,
  getDefaultBackupSettings,
  loadRawBackupSettings,
  loadRecentBackupLogs,
  stripSecretFromSettings,
} from "@/lib/backup.server";
import { sanitizeSelectedTables } from "@/lib/backup-tables";
import { enforceStepUpIfEnrolled } from "@/lib/admin-security.server";
import { classifyDbError } from "@/lib/admin-auth-fetch";

const SaveSchema = z.object({
  action: z.enum(["save", "disconnect"]).optional().default("save"),
  target_email: z.string().trim().max(180).optional(),
  drive_folder_name: z.string().trim().min(2).max(80).optional(),
  selected_tables: z.array(z.string()).optional(),
  retention_days: z.number().int().min(7).max(365).optional(),
  encrypt_archives: z.boolean().optional(),
  enabled: z.boolean().optional(),
});

export const Route = createFileRoute("/api/backups/config")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const auth = await authorizeAdminBearer(request);
        if (!auth.ok) {
          return Response.json({ ok: false, error: auth.error }, { status: auth.status });
        }

        const env = getBackupEnvStatus();
        if (!env.supabaseReady) {
          return Response.json({
            ok: true,
            dbReady: false,
            dbIssue: "db_unconfigured",
            dbError: "Missing or invalid SUPABASE_URL / SUPABASE_SECRET_KEY (or SUPABASE_SERVICE_ROLE_KEY) on the server.",
            env,
            settings: getDefaultBackupSettings(),
            logs: [],
          });
        }

        try {
          const [raw, logs] = await Promise.all([
            loadRawBackupSettings(),
            loadRecentBackupLogs(25),
          ]);
          return Response.json({
            ok: true,
            dbReady: true,
            dbIssue: "none",
            env,
            settings: stripSecretFromSettings(raw),
            logs,
          });
        } catch (err) {
          const message = err instanceof Error ? err.message : "Could not load backup settings";
          return Response.json({
            ok: true,
            dbReady: false,
            dbIssue: classifyDbError(message),
            dbError: message,
            env,
            settings: getDefaultBackupSettings(),
            logs: [],
          });
        }
      },

      POST: async ({ request }) => {
        const auth = await authorizeAdminBearer(request);
        if (!auth.ok) {
          return Response.json({ ok: false, error: auth.error }, { status: auth.status });
        }

        const stepCheck = await enforceStepUpIfEnrolled(request, auth.userId, "backup_config");
        if (!stepCheck.ok) {
          return Response.json({ ok: false, error: stepCheck.error }, { status: stepCheck.status });
        }

        let rawBody: unknown;
        try {
          rawBody = await request.json();
        } catch {
          return Response.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
        }

        const parsed = SaveSchema.safeParse(rawBody);
        if (!parsed.success) {
          return Response.json(
            { ok: false, error: "Invalid backup configuration payload" },
            { status: 400 },
          );
        }

        const data = parsed.data;
        const supabase = await getAdminClient();

        if (data.action === "disconnect") {
          const { error } = await supabase.from("backup_settings").upsert({
            id: "default",
            google_connected: false,
            google_refresh_token_enc: null,
            drive_folder_id: null,
            enabled: false,
            updated_at: new Date().toISOString(),
          });
          if (error) {
            return Response.json({ ok: false, error: error.message }, { status: 500 });
          }
          const updated = await loadRawBackupSettings();
          return Response.json({ ok: true, settings: stripSecretFromSettings(updated) });
        }

        if (
          data.target_email !== undefined &&
          data.target_email !== "" &&
          !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.target_email)
        ) {
          return Response.json({ ok: false, error: "Enter a valid Gmail / email address." }, { status: 400 });
        }

        const existing = await loadRawBackupSettings();
        const current = stripSecretFromSettings(existing);
        const nextTables =
          data.selected_tables !== undefined
            ? sanitizeSelectedTables(data.selected_tables)
            : current.selected_tables;

        if (nextTables.length === 0) {
          return Response.json(
            { ok: false, error: "Select at least one table to back up." },
            { status: 400 },
          );
        }

        const cleanFolder = (data.drive_folder_name ?? current.drive_folder_name)
          .replace(/['\\]/g, "")
          .trim() || "AYMO Backups";

        const { error } = await supabase.from("backup_settings").upsert({
          id: "default",
          target_email: data.target_email ?? current.target_email,
          drive_folder_name: cleanFolder,
          drive_folder_id: cleanFolder !== current.drive_folder_name ? null : current.drive_folder_id,
          selected_tables: nextTables,
          retention_days: data.retention_days ?? current.retention_days,
          encrypt_archives: data.encrypt_archives ?? current.encrypt_archives,
          enabled: data.enabled ?? current.enabled,
          updated_at: new Date().toISOString(),
        });

        if (error) {
          return Response.json({ ok: false, error: error.message }, { status: 500 });
        }

        const updated = await loadRawBackupSettings();
        return Response.json({ ok: true, settings: stripSecretFromSettings(updated) });
      },
    },
  },
});
