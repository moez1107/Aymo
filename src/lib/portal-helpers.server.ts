type AdminContext = {
  supabase?: {
    rpc: (
      name: "has_role",
      args: { _user_id: string; _role: "admin" },
    ) => Promise<{ data: unknown; error: unknown }>;
  };
  userId: string;
};

/** Throws unless the caller has the admin role. */
export async function assertAdmin(context: AdminContext) {
  if (!context?.userId) throw new Error("Unauthorized");
  const { data, error } = await context.supabase?.rpc("has_role", {
    _user_id: context.userId,
    _role: "admin",
  }) ?? { data: false, error: true };
  if (!error && data === true) return;
  throw new Error("Forbidden: Admin access required");
}

export function cleanEmail(v: unknown) {
  const email = String(v ?? "")
    .trim()
    .toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Invalid email address");
  return email;
}

export function cleanPassword(v: unknown) {
  const pw = String(v ?? "");
  if (pw.length < 8) throw new Error("Password must be at least 8 characters");
  return pw;
}
