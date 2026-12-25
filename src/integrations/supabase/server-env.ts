/**
 * Zero-dependency server environment resolver for Supabase credentials.
 * Supports both new Supabase opaque keys (`SUPABASE_SECRET_KEY` = `sb_secret_...`)
 * and legacy service role JWT keys (`SUPABASE_SERVICE_ROLE_KEY` = `eyJ...`).
 */

export function getSupabaseServerUrl(env: NodeJS.ProcessEnv = process.env): string {
  return (env["SUPABASE_URL"] || env["VITE_SUPABASE_URL"] || "").trim();
}

export function getSupabaseServerKey(env: NodeJS.ProcessEnv = process.env): string {
  return (env["SUPABASE_SERVICE_ROLE_KEY"] || env["SUPABASE_SECRET_KEY"] || "").trim();
}

export function isSupabaseServerReady(env: NodeJS.ProcessEnv = process.env): boolean {
  return Boolean(getSupabaseServerUrl(env) && getSupabaseServerKey(env));
}

export function getSupabaseServerConfigIssue(env: NodeJS.ProcessEnv = process.env): string | null {
  const url = getSupabaseServerUrl(env);
  const key = getSupabaseServerKey(env);
  if (!url || !key) {
    const missing = [
      ...(!url ? ["SUPABASE_URL"] : []),
      ...(!key ? ["SUPABASE_SECRET_KEY (or SUPABASE_SERVICE_ROLE_KEY)"] : []),
    ];
    return `Server is missing ${missing.join(" and ")} environment variable(s).`;
  }
  if (/your_actual_key|["'\s]/.test(key)) {
    return "SUPABASE_SECRET_KEY / SUPABASE_SERVICE_ROLE_KEY contains a placeholder prefix, quote, or whitespace. Paste only the raw key (for example sb_secret_...).";
  }
  return null;
}
