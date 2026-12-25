import { createFileRoute } from "@tanstack/react-router";
import { verifyCronSecretHeader } from "@/lib/backup-crypto.server";
import { runGoogleDriveBackup } from "@/lib/backup.server";

async function handleCron(request: Request): Promise<Response> {
  const allowed = verifyCronSecretHeader(request.headers.get("authorization"), [
    process.env["CRON_SECRET"],
    process.env["LOVABLE_CRON_SECRET"],
    process.env["LOVABLE_CRON_SECRET_PREVIOUS"],
  ]);

  if (!allowed) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const result = await runGoogleDriveBackup("cron");
  return Response.json(result, { status: result.ok ? 200 : 500 });
}

export const Route = createFileRoute("/api/cron/backup")({
  server: {
    handlers: {
      GET: async ({ request }) => handleCron(request),
      POST: async ({ request }) => handleCron(request),
    },
  },
});
