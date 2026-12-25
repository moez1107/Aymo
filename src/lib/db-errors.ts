export type DbIssueKind =
  | "none"
  | "db_unconfigured"
  | "migration_pending"
  | "permission_denied"
  | "auth_key_error"
  | "db_error";

/** Zero-dependency Supabase/PostgREST error classifier shared by server, UI, and tests. */
export function classifyDbError(message: string | null | undefined): DbIssueKind {
  const m = (message || "").toLowerCase();
  if (!m) return "none";
  if (
    m.includes("missing supabase environment") ||
    m.includes("database service is not configured") ||
    m.includes("supabase_service_role_key") ||
    m.includes("supabase_secret_key") ||
    m.includes("supabase_url") ||
    m.includes("placeholder prefix")
  ) {
    return "db_unconfigured";
  }
  if (
    m.includes("invalid api key") ||
    m.includes("unregistered api key") ||
    m.includes("wrong api key") ||
    m.includes("jwt expired") ||
    m.includes("invalid jwt")
  ) {
    return "auth_key_error";
  }
  if (m.includes("permission denied") || m.includes("42501")) {
    return "permission_denied";
  }
  if (
    m.includes("does not exist") ||
    m.includes("42p01") ||
    m.includes("pgrst205") ||
    m.includes("could not find the table") ||
    m.includes("schema cache")
  ) {
    return "migration_pending";
  }
  return "db_error";
}
