import { supabase } from "@/integrations/supabase/legacy-client";
export { classifyDbError, type DbIssueKind } from "./db-errors";

/**
 * Returns a fresh Supabase access token, automatically refreshing if the session
 * is within 60 seconds of expiry.
 */
export async function getValidBearerToken(forceRefresh = false): Promise<string | null> {
  try {
    if (!forceRefresh) {
      const { data } = await supabase.auth.getSession();
      const session = data.session;
      if (session?.access_token) {
        const expSec = session.expires_at ?? 0;
        const nowSec = Math.floor(Date.now() / 1000);
        if (!expSec || expSec - nowSec > 60) {
          return session.access_token;
        }
      }
    }

    const { data: refreshed, error } = await supabase.auth.refreshSession();
    if (error || !refreshed.session?.access_token) {
      const { data: fallback } = await supabase.auth.getSession();
      return fallback.session?.access_token ?? null;
    }
    return refreshed.session.access_token;
  } catch {
    return null;
  }
}

/**
 * Performs an authenticated fetch with the admin Bearer JWT.
 * If the server responds 401, refreshes the Supabase session once and retries automatically.
 */
export async function adminAuthedFetch(
  input: string,
  init: RequestInit = {},
): Promise<Response> {
  const token = await getValidBearerToken(false);
  if (!token) {
    return Response.json(
      { ok: false, error: "Not signed in. Please log in to the admin panel again." },
      { status: 401 },
    );
  }

  const doFetch = (bearer: string) => {
    const headers = new Headers(init.headers);
    headers.set("Authorization", `Bearer ${bearer}`);
    return fetch(input, {
      ...init,
      credentials: init.credentials ?? "include",
      headers,
    });
  };

  const first = await doFetch(token);
  if (first.status !== 401) return first;

  const renewed = await getValidBearerToken(true);
  if (!renewed || renewed === token) return first;

  return doFetch(renewed);
}
