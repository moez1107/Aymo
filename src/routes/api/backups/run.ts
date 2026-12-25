import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import {
  authorizeAdminBearer,
  exportSelectedTablesArchive,
  getAdminClient,
  loadRawBackupSettings,
  runGoogleDriveBackup,
  stripSecretFromSettings,
} from "@/lib/backup.server";
import { sanitizeSelectedTables } from "@/lib/backup-tables";

const RunBodySchema = z.object({
  action: z.enum(["drive", "download"]).optional().default("drive"),
  selected_tables: z.array(z.string()).optional(),
  encrypt_archives: z.boolean().optional(),
});

export const Route = createFileRoute("/api/backups/run")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const auth = await authorizeAdminBearer(request);
        if (!auth.ok) {
          return Response.json({ ok: false, error: auth.error }, { status: auth.status });
        }

        let body: unknown = {};
        try {
          body = await request.json();
        } catch {
          body = {};
        }
        const parsed = RunBodySchema.safeParse(body);
        if (!parsed.success) {
          return Response.json({ ok: false, error: "Invalid request payload" }, { status: 400 });
        }

        if (parsed.data.action === "download") {
          const startedAt = Date.now();
          try {
            const raw = await loadRawBackupSettings().catch(() => null);
            const settings = stripSecretFromSettings(raw);
            const tables = parsed.data.selected_tables
              ? sanitizeSelectedTables(parsed.data.selected_tables)
              : settings.selected_tables;
            const archive = await exportSelectedTablesArchive(
              tables,
              parsed.data.encrypt_archives ?? false,
            );
            const supabase = await getAdminClient();
            await supabase.from("backup_logs").insert({
              triggered_by: "download",
              status: "success",
              target_email: settings.target_email || auth.email,
              tables_included: tables,
              row_counts: archive.rowCounts,
              total_rows: archive.totalRows,
              file_name: archive.fileName,
              file_size_bytes: archive.buffer.length,
              duration_ms: Date.now() - startedAt,
            }).catch(() => {});

            return new Response(new Uint8Array(archive.buffer), {
              status: 200,
              headers: {
                "content-type": archive.mimeType,
                "content-disposition": `attachment; filename="${archive.fileName}"`,
                "cache-control": "no-store",
              },
            });
          } catch (err) {
            return Response.json(
              { ok: false, error: err instanceof Error ? err.message : "Export failed" },
              { status: 500 },
            );
          }
        }

        const result = await runGoogleDriveBackup("manual");
        return Response.json(result, { status: result.ok ? 200 : 500 });
      },
    },
  },
});
