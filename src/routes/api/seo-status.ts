import { createFileRoute } from "@tanstack/react-router";

async function isAuthorizedAdmin(request: Request): Promise<boolean> {
  const authHeader = request.headers.get("authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) return false;
  const token = authHeader.slice(7).trim();
  if (!token || token.split(".").length !== 3) return false;
  try {
    const { supabaseAdmin: typed } = await import("@/integrations/supabase/legacy-client.server");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const admin = typed as any;
    const { data: userRes, error } = await admin.auth.getUser(token);
    const user = userRes?.user;
    if (error || !user?.id) return false;
    if (user.app_metadata?.role === "admin") return true;
    const { data: roleRow } = await admin
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .eq("role", "admin")
      .maybeSingle();
    return Boolean(roleRow);
  } catch {
    return false;
  }
}

export const Route = createFileRoute("/api/seo-status")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const ok = await isAuthorizedAdmin(request);
        if (!ok) {
          return new Response(JSON.stringify({ error: "Admin authentication required" }), {
            status: 401,
            headers: { "Content-Type": "application/json" },
          });
        }

        // Only expose boolean configuration state — never leak secret values.
        const gscConfigured = Boolean(
          process.env["GOOGLE_CLIENT_ID"] &&
            process.env["GOOGLE_CLIENT_SECRET"] &&
            process.env["GOOGLE_REDIRECT_URI"],
        );
        const bingConfigured = Boolean(process.env["BING_WEBMASTER_API_KEY"]);
        const indexNowConfigured = Boolean(process.env["INDEXNOW_KEY"]);
        const serpConfigured = Boolean(process.env["SERP_PROVIDER_API_KEY"]);
        const backlinkConfigured = Boolean(process.env["BACKLINK_PROVIDER_API_KEY"]);
        const aiVisibilityConfigured = Boolean(process.env["AI_VISIBILITY_API_KEY"]);

        return new Response(
          JSON.stringify({
            checkedAt: new Date().toISOString(),
            providers: {
              googleSearchConsole: { configured: gscConfigured, missingEnv: gscConfigured ? [] : ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET", "GOOGLE_REDIRECT_URI"] },
              bingWebmaster: { configured: bingConfigured, missingEnv: bingConfigured ? [] : ["BING_WEBMASTER_API_KEY"] },
              indexNow: { configured: indexNowConfigured, missingEnv: indexNowConfigured ? [] : ["INDEXNOW_KEY"] },
              serpRankTracker: { configured: serpConfigured, missingEnv: serpConfigured ? [] : ["SERP_PROVIDER_API_KEY"] },
              backlinkProvider: { configured: backlinkConfigured, missingEnv: backlinkConfigured ? [] : ["BACKLINK_PROVIDER_API_KEY"] },
              aiVisibility: { configured: aiVisibilityConfigured, missingEnv: aiVisibilityConfigured ? [] : ["AI_VISIBILITY_API_KEY"] },
            },
          }),
          {
            status: 200,
            headers: {
              "Content-Type": "application/json",
              "Cache-Control": "no-store",
            },
          },
        );
      },
    },
  },
});
