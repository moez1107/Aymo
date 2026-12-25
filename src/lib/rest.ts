/**
 * Ultra-light PostgREST reader/writer for public (anon) traffic.
 *
 * The full supabase-js SDK pulls in auth + realtime + storage (~150 kB gzip)
 * which the public marketing site never needs. Auth and the admin panel keep
 * using the generated supabase client; everything public goes through here.
 */

function normalizeEnvValue(value: string | undefined): string {
  const trimmed = (value || "").trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function getRestConfig(): { base: string; key: string } {
  const env = typeof process !== "undefined" ? process.env : undefined;
  const base = normalizeEnvValue(
    (import.meta.env["VITE_SUPABASE_URL"] as string | undefined) ??
      env?.["VITE_SUPABASE_URL"] ??
      env?.["SUPABASE_URL"],
  );
  const key = normalizeEnvValue(
    (import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] as string | undefined) ??
      env?.["VITE_SUPABASE_PUBLISHABLE_KEY"] ??
      env?.["SUPABASE_PUBLISHABLE_KEY"],
  );
  return { base, key };
}

function headers(key: string, extra?: Record<string, string>): Record<string, string> {
  return { apikey: key, "content-type": "application/json", ...extra };
}

export type SelectOptions = {
  select?: string;
  /** Equality filters, e.g. { published: true, slug: "abc" } */
  eq?: Record<string, string | number | boolean>;
  order?: { column: string; ascending?: boolean };
  limit?: number;
};

function buildUrl(base: string, table: string, opts: SelectOptions): string {
  const params = new URLSearchParams();
  params.set("select", opts.select ?? "*");
  for (const [k, v] of Object.entries(opts.eq ?? {})) params.set(k, `eq.${v}`);
  if (opts.order) params.set("order", `${opts.order.column}.${opts.order.ascending === false ? "desc" : "asc"}`);
  if (opts.limit) params.set("limit", String(opts.limit));
  return `${base}/rest/v1/${table}?${params.toString()}`;
}

/** Select rows. Never throws — returns [] on failure so SSR can't crash. */
export async function dbSelect<T>(table: string, opts: SelectOptions = {}): Promise<T[]> {
  const { base, key } = getRestConfig();
  if (!base || !key) return [];
  try {
    const res = await fetch(buildUrl(base, table, opts), { headers: headers(key) });
    if (!res.ok) return [];
    return (await res.json()) as T[];
  } catch {
    return [];
  }
}

/** Select a single row (or null). */
export async function dbSelectOne<T>(table: string, opts: SelectOptions = {}): Promise<T | null> {
  const rows = await dbSelect<T>(table, { ...opts, limit: 1 });
  return rows[0] ?? null;
}

/** Insert a row. Returns an error message on failure, or null on success. */
export async function dbInsert(table: string, row: Record<string, unknown>): Promise<string | null> {
  const { base, key } = getRestConfig();
  if (!base || !key) return "Database not configured. Please set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.";
  try {
    const res = await fetch(`${base}/rest/v1/${table}`, {
      method: "POST",
      headers: headers(key, { Prefer: "return=minimal" }),
      body: JSON.stringify(row),
    });
    if (!res.ok) return (await res.text()) || `Request failed (${res.status})`;
    return null;
  } catch (error) {
    return error instanceof Error ? error.message : "Network error";
  }
}
