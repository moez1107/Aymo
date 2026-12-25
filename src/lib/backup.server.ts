import { gzipSync } from "node:zlib";
import {
  decryptSecret,
  encryptSecret,
  getBackupEncryptionKey,
} from "./backup-crypto.server";
import {
  DEFAULT_BACKUP_TABLES,
  sanitizeSelectedTables,
} from "./backup-tables";
import {
  getSupabaseServerConfigIssue,
  isSupabaseServerReady,
} from "../integrations/supabase/server-env.ts";

export interface BackupSettingsSafe {
  id: string;
  target_email: string;
  drive_folder_name: string;
  drive_folder_id: string | null;
  selected_tables: string[];
  schedule_hour_pkt: number;
  retention_days: number;
  encrypt_archives: boolean;
  enabled: boolean;
  google_connected: boolean;
  last_run_at: string | null;
  last_status: string | null;
  last_error: string | null;
  updated_at: string | null;
}

export interface BackupEnvStatus {
  supabaseReady: boolean;
  googleOAuthReady: boolean;
  encryptionKeyReady: boolean;
  cronSecretReady: boolean;
  emailAlertsReady: boolean;
  missingEnv: string[];
}

export const DRIVE_BACKUP_SCOPE = "https://www.googleapis.com/auth/drive.file";
const SETTINGS_ID = "default";
const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const GOOGLE_DRIVE_API = "https://www.googleapis.com/drive/v3";
const GOOGLE_DRIVE_UPLOAD = "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink,size";

export function getBackupEnvStatus(): BackupEnvStatus {
  const supabaseIssue = getSupabaseServerConfigIssue();
  const supabaseReady = isSupabaseServerReady() && !supabaseIssue;
  const googleOAuthReady = Boolean(
    process.env["GOOGLE_CLIENT_ID"] && process.env["GOOGLE_CLIENT_SECRET"],
  );
  const encryptionKeyReady = Boolean(getBackupEncryptionKey());
  const cronSecretReady = Boolean(
    process.env["CRON_SECRET"]?.trim() || process.env["LOVABLE_CRON_SECRET"]?.trim(),
  );
  const emailAlertsReady = Boolean(process.env["RESEND_API_KEY"]?.trim());

  const missingEnv: string[] = [];
  if (!supabaseReady) missingEnv.push("SUPABASE_URL / SUPABASE_SECRET_KEY (or SUPABASE_SERVICE_ROLE_KEY)");
  if (!googleOAuthReady) missingEnv.push("GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET");
  if (!encryptionKeyReady) missingEnv.push("BACKUP_ENCRYPTION_KEY (min 16 chars)");
  if (!cronSecretReady) missingEnv.push("CRON_SECRET");

  return {
    supabaseReady,
    googleOAuthReady,
    encryptionKeyReady,
    cronSecretReady,
    emailAlertsReady,
    missingEnv,
  };
}

export function getDefaultBackupSettings(): BackupSettingsSafe {
  return {
    id: SETTINGS_ID,
    target_email: "",
    drive_folder_name: "AYMO Backups",
    drive_folder_id: null,
    selected_tables: [...DEFAULT_BACKUP_TABLES],
    schedule_hour_pkt: 0,
    retention_days: 30,
    encrypt_archives: true,
    enabled: false,
    google_connected: false,
    last_run_at: null,
    last_status: null,
    last_error: null,
    updated_at: null,
  };
}

export function resolveBackupRedirectUri(requestUrl?: string): string {
  const explicit = process.env["GOOGLE_DRIVE_REDIRECT_URI"]?.trim();
  if (explicit) return explicit;
  const appUrl = process.env["BACKUP_APP_URL"]?.trim() || process.env["APP_URL"]?.trim();
  if (appUrl) return `${appUrl.replace(/\/+$/, "")}/api/backups/oauth`;
  if (requestUrl) {
    const url = new URL(requestUrl);
    return `${url.origin}/api/backups/oauth`;
  }
  return "https://aymo.digital/api/backups/oauth";
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function getAdminClient(): Promise<any> {
  const { supabaseAdmin } = await import("@/integrations/supabase/legacy-client.server");
  return supabaseAdmin;
}

/** Authenticates an admin Bearer JWT against the database has_role RPC only. */
export async function authorizeAdminBearer(
  request: Request,
): Promise<{ ok: true; userId: string; email: string } | { ok: false; status: number; error: string }> {
  const authHeader = request.headers.get("authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return { ok: false, status: 401, error: "Authentication required" };
  }
  const token = authHeader.slice(7).trim();
  if (!token || token.split(".").length !== 3) {
    return { ok: false, status: 401, error: "Invalid authentication token" };
  }
  const configIssue = getSupabaseServerConfigIssue();
  if (configIssue) {
    return {
      ok: false,
      status: 503,
      error: configIssue,
    };
  }
  try {
    const supabase = await getAdminClient();
    const { data: userRes, error: userErr } = await supabase.auth.getUser(token);
    const user = userRes?.user;
    if (userErr || !user?.id) {
      const raw = userErr?.message || "";
      if (/api key|unregistered/i.test(raw)) {
        return {
          ok: false,
          status: 503,
          error: `Server Supabase key rejected: ${raw}. Verify SUPABASE_URL and SUPABASE_SECRET_KEY (or SUPABASE_SERVICE_ROLE_KEY) match the same project.`,
        };
      }
      return {
        ok: false,
        status: 401,
        error: raw ? `Invalid or expired session (${raw})` : "Invalid or expired session",
      };
    }
    const { data: isAdmin, error: roleErr } = await supabase.rpc("has_role", {
      _user_id: user.id,
      _role: "admin",
    });
    if (roleErr) {
      return { ok: false, status: 500, error: `Role check failed: ${roleErr.message}` };
    }
    if (!isAdmin) {
      return { ok: false, status: 403, error: "Admin access required" };
    }
    return { ok: true, userId: user.id, email: String(user.email || "") };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "unknown error";
    return { ok: false, status: 500, error: `Authorization check failed: ${msg}` };
  }
}

export function stripSecretFromSettings(row: Record<string, unknown> | null): BackupSettingsSafe {
  if (!row) return getDefaultBackupSettings();
  return {
    id: String(row["id"] || SETTINGS_ID),
    target_email: String(row["target_email"] || ""),
    drive_folder_name: String(row["drive_folder_name"] || "AYMO Backups"),
    drive_folder_id: row["drive_folder_id"] ? String(row["drive_folder_id"]) : null,
    selected_tables: Array.isArray(row["selected_tables"])
      ? sanitizeSelectedTables(row["selected_tables"])
      : [...DEFAULT_BACKUP_TABLES],
    schedule_hour_pkt: Number(row["schedule_hour_pkt"] ?? 0),
    retention_days: Math.min(365, Math.max(7, Number(row["retention_days"] ?? 30))),
    encrypt_archives: Boolean(row["encrypt_archives"] ?? true),
    enabled: Boolean(row["enabled"]),
    google_connected: Boolean(row["google_connected"] && row["google_refresh_token_enc"]),
    last_run_at: row["last_run_at"] ? String(row["last_run_at"]) : null,
    last_status: row["last_status"] ? String(row["last_status"]) : null,
    last_error: row["last_error"] ? String(row["last_error"]) : null,
    updated_at: row["updated_at"] ? String(row["updated_at"]) : null,
  };
}

export async function loadRawBackupSettings(): Promise<Record<string, unknown> | null> {
  const supabase = await getAdminClient();
  const { data, error } = await supabase
    .from("backup_settings")
    .select("*")
    .eq("id", SETTINGS_ID)
    .maybeSingle();
  if (error) {
    throw new Error(`backup_settings read failed: ${error.message}`);
  }
  return (data as Record<string, unknown> | null) ?? null;
}

export async function loadRecentBackupLogs(limit = 20): Promise<Record<string, unknown>[]> {
  const supabase = await getAdminClient();
  const { data, error } = await supabase
    .from("backup_logs")
    .select("id,triggered_by,status,target_email,tables_included,row_counts,total_rows,file_name,file_size_bytes,drive_file_id,drive_folder_url,error_message,duration_ms,created_at")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error || !Array.isArray(data)) return [];
  return data as Record<string, unknown>[];
}

export async function exchangeDriveCode(code: string, redirectUri: string): Promise<{
  refreshToken?: string;
  accessToken: string;
}> {
  const clientId = process.env["GOOGLE_CLIENT_ID"]?.trim();
  const clientSecret = process.env["GOOGLE_CLIENT_SECRET"]?.trim();
  if (!clientId || !clientSecret) {
    throw new Error("Missing GOOGLE_CLIENT_ID or GOOGLE_CLIENT_SECRET");
  }
  const resp = await fetch(GOOGLE_TOKEN_URL, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    }),
  });
  const json = (await resp.json()) as {
    access_token?: string;
    refresh_token?: string;
    error_description?: string;
    error?: string;
  };
  if (!resp.ok || !json.access_token) {
    throw new Error(json.error_description || json.error || "Google OAuth token exchange failed");
  }
  return {
    accessToken: json.access_token,
    ...(json.refresh_token ? { refreshToken: json.refresh_token } : {}),
  };
}

async function refreshDriveAccessToken(refreshToken: string): Promise<string> {
  const clientId = process.env["GOOGLE_CLIENT_ID"]?.trim();
  const clientSecret = process.env["GOOGLE_CLIENT_SECRET"]?.trim();
  if (!clientId || !clientSecret) {
    throw new Error("Missing GOOGLE_CLIENT_ID or GOOGLE_CLIENT_SECRET");
  }
  const resp = await fetch(GOOGLE_TOKEN_URL, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      refresh_token: refreshToken,
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: "refresh_token",
    }),
  });
  const json = (await resp.json()) as { access_token?: string; error_description?: string; error?: string };
  if (!resp.ok || !json.access_token) {
    throw new Error(json.error_description || json.error || "Failed to refresh Google Drive token");
  }
  return json.access_token;
}

async function ensureDriveFolder(
  accessToken: string,
  folderName: string,
  existingFolderId: string | null,
): Promise<{ id: string; url: string }> {
  const safeName = folderName.replace(/['\\]/g, "").trim() || "AYMO Backups";

  if (existingFolderId) {
    const check = await fetch(
      `${GOOGLE_DRIVE_API}/files/${encodeURIComponent(existingFolderId)}?fields=id,trashed,webViewLink`,
      { headers: { Authorization: `Bearer ${accessToken}` } },
    );
    if (check.ok) {
      const info = (await check.json()) as { id?: string; trashed?: boolean; webViewLink?: string };
      if (info.id && !info.trashed) {
        return {
          id: info.id,
          url: info.webViewLink || `https://drive.google.com/drive/folders/${info.id}`,
        };
      }
    }
  }

  const query = `mimeType='application/vnd.google-apps.folder' and name='${safeName}' and trashed=false`;
  const search = await fetch(
    `${GOOGLE_DRIVE_API}/files?q=${encodeURIComponent(query)}&fields=files(id,name,webViewLink)&pageSize=5`,
    { headers: { Authorization: `Bearer ${accessToken}` } },
  );
  if (search.ok) {
    const data = (await search.json()) as { files?: { id: string; webViewLink?: string }[] };
    const found = data.files?.[0];
    if (found?.id) {
      return {
        id: found.id,
        url: found.webViewLink || `https://drive.google.com/drive/folders/${found.id}`,
      };
    }
  }

  const created = await fetch(`${GOOGLE_DRIVE_API}/files?fields=id,webViewLink`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      name: safeName,
      mimeType: "application/vnd.google-apps.folder",
    }),
  });
  const folder = (await created.json()) as { id?: string; webViewLink?: string; error?: { message?: string } };
  if (!created.ok || !folder.id) {
    throw new Error(folder.error?.message || "Failed to create Google Drive backup folder");
  }
  return {
    id: folder.id,
    url: folder.webViewLink || `https://drive.google.com/drive/folders/${folder.id}`,
  };
}

async function uploadBufferToDrive(
  accessToken: string,
  folderId: string,
  fileName: string,
  mimeType: string,
  content: Buffer,
): Promise<{ id: string; webViewLink: string }> {
  const boundary = `aymo_backup_${Date.now().toString(16)}`;
  const metadata = JSON.stringify({ name: fileName, parents: [folderId] });
  const prefix = Buffer.from(
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metadata}\r\n--${boundary}\r\nContent-Type: ${mimeType}\r\n\r\n`,
    "utf8",
  );
  const suffix = Buffer.from(`\r\n--${boundary}--`, "utf8");
  const body = Buffer.concat([prefix, content, suffix]);

  const resp = await fetch(GOOGLE_DRIVE_UPLOAD, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "content-type": `multipart/related; boundary=${boundary}`,
    },
    body,
  });
  const json = (await resp.json()) as { id?: string; webViewLink?: string; error?: { message?: string } };
  if (!resp.ok || !json.id) {
    throw new Error(json.error?.message || "Google Drive upload failed");
  }
  return {
    id: json.id,
    webViewLink: json.webViewLink || `https://drive.google.com/file/d/${json.id}/view`,
  };
}

async function pruneOldBackups(accessToken: string, folderId: string, retentionDays: number): Promise<void> {
  const cutoffIso = new Date(Date.now() - retentionDays * 86_400_000).toISOString();
  const q = `'${folderId}' in parents and trashed=false and createdTime < '${cutoffIso}' and name contains 'aymo-backup-'`;
  const resp = await fetch(
    `${GOOGLE_DRIVE_API}/files?q=${encodeURIComponent(q)}&fields=files(id,name)&pageSize=50`,
    { headers: { Authorization: `Bearer ${accessToken}` } },
  );
  if (!resp.ok) return;
  const data = (await resp.json()) as { files?: { id: string }[] };
  for (const file of data.files ?? []) {
    await fetch(`${GOOGLE_DRIVE_API}/files/${encodeURIComponent(file.id)}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${accessToken}` },
    }).catch(() => {});
  }
}

export async function exportSelectedTablesArchive(
  tables: string[],
  encrypt: boolean,
): Promise<{
  buffer: Buffer;
  fileName: string;
  mimeType: string;
  rowCounts: Record<string, number>;
  totalRows: number;
  skippedTables: string[];
}> {
  const safeTables = sanitizeSelectedTables(tables);
  if (safeTables.length === 0) {
    throw new Error("Select at least one table to back up.");
  }

  const supabase = await getAdminClient();
  const exported: Record<string, unknown[]> = {};
  const rowCounts: Record<string, number> = {};
  const skippedTables: string[] = [];
  let totalRows = 0;

  for (const table of safeTables) {
    const { data, error } = await supabase.from(table).select("*").limit(50_000);
    if (error) {
      skippedTables.push(table);
      rowCounts[table] = 0;
      continue;
    }
    const rows = Array.isArray(data) ? data : [];
    exported[table] = rows;
    rowCounts[table] = rows.length;
    totalRows += rows.length;
  }

  const dateStamp = new Date().toISOString().slice(0, 10);
  const timeStamp = new Date().toISOString().slice(11, 19).replace(/:/g, "-");
  const payload = JSON.stringify({
    brand: "AYMO DIGITAL",
    exported_at: new Date().toISOString(),
    tables_included: Object.keys(exported),
    skipped_tables: skippedTables,
    row_counts: rowCounts,
    total_rows: totalRows,
    data: exported,
  });

  const compressed = gzipSync(Buffer.from(payload, "utf8"));
  const encKey = getBackupEncryptionKey();

  if (encrypt && encKey) {
    const encryptedText = encryptSecret(compressed, encKey);
    return {
      buffer: Buffer.from(encryptedText, "utf8"),
      fileName: `aymo-backup-${dateStamp}_${timeStamp}.json.gz.enc`,
      mimeType: "application/octet-stream",
      rowCounts,
      totalRows,
      skippedTables,
    };
  }

  return {
    buffer: compressed,
    fileName: `aymo-backup-${dateStamp}_${timeStamp}.json.gz`,
    mimeType: "application/gzip",
    rowCounts,
    totalRows,
    skippedTables,
  };
}

async function sendFailureAlertEmail(to: string, errorMessage: string): Promise<void> {
  const apiKey = process.env["RESEND_API_KEY"]?.trim();
  if (!apiKey || !to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) return;
  const from = process.env["EMAIL_FROM"]?.trim() || "AYMO Backups <no-reply@aymo.digital>";
  await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject: "AYMO Nightly Backup Alert — Action Needed",
      text: `Your scheduled AYMO DIGITAL nightly backup failed at ${new Date().toISOString()}.\n\nReason: ${errorMessage}\n\nOpen /admin/backups to inspect the log and reconnect if required.`,
    }),
  }).catch(() => {});
}

export interface BackupRunResult {
  ok: boolean;
  status: "success" | "failed" | "skipped";
  fileName?: string;
  fileSizeBytes?: number;
  totalRows?: number;
  rowCounts?: Record<string, number>;
  driveFileId?: string;
  driveFolderUrl?: string;
  error?: string;
}

export async function runGoogleDriveBackup(
  triggeredBy: "cron" | "manual",
): Promise<BackupRunResult> {
  const startedAt = Date.now();
  const supabase = await getAdminClient();
  const raw = await loadRawBackupSettings();
  const settings = stripSecretFromSettings(raw);

  if (triggeredBy === "cron" && !settings.enabled) {
    await supabase.from("backup_logs").insert({
      triggered_by: triggeredBy,
      status: "skipped",
      target_email: settings.target_email,
      tables_included: settings.selected_tables,
      error_message: "Nightly backup schedule is currently paused.",
      duration_ms: Date.now() - startedAt,
    }).catch(() => {});
    return { ok: true, status: "skipped", error: "Nightly backup is paused." };
  }

  try {
    const encryptedRefresh = raw?.["google_refresh_token_enc"];
    if (!encryptedRefresh || typeof encryptedRefresh !== "string") {
      throw new Error("Google Drive is not connected yet. Connect your Gmail in /admin/backups.");
    }
    const encKey = getBackupEncryptionKey();
    if (!encKey) {
      throw new Error("BACKUP_ENCRYPTION_KEY is not configured on the server.");
    }

    const refreshToken = decryptSecret(encryptedRefresh, encKey).toString("utf8");
    const accessToken = await refreshDriveAccessToken(refreshToken);
    const folder = await ensureDriveFolder(
      accessToken,
      settings.drive_folder_name,
      settings.drive_folder_id,
    );

    const archive = await exportSelectedTablesArchive(
      settings.selected_tables,
      settings.encrypt_archives,
    );

    const uploaded = await uploadBufferToDrive(
      accessToken,
      folder.id,
      archive.fileName,
      archive.mimeType,
      archive.buffer,
    );

    await pruneOldBackups(accessToken, folder.id, settings.retention_days);

    const durationMs = Date.now() - startedAt;
    await supabase.from("backup_settings").upsert({
      id: SETTINGS_ID,
      drive_folder_id: folder.id,
      last_run_at: new Date().toISOString(),
      last_status: "success",
      last_error: null,
      updated_at: new Date().toISOString(),
    });

    await supabase.from("backup_logs").insert({
      triggered_by: triggeredBy,
      status: "success",
      target_email: settings.target_email,
      tables_included: settings.selected_tables,
      row_counts: archive.rowCounts,
      total_rows: archive.totalRows,
      file_name: archive.fileName,
      file_size_bytes: archive.buffer.length,
      drive_file_id: uploaded.id,
      drive_folder_url: folder.url,
      duration_ms: durationMs,
    });

    return {
      ok: true,
      status: "success",
      fileName: archive.fileName,
      fileSizeBytes: archive.buffer.length,
      totalRows: archive.totalRows,
      rowCounts: archive.rowCounts,
      driveFileId: uploaded.id,
      driveFolderUrl: folder.url,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Backup failed";
    await supabase.from("backup_settings").upsert({
      id: SETTINGS_ID,
      last_run_at: new Date().toISOString(),
      last_status: "failed",
      last_error: message,
      updated_at: new Date().toISOString(),
    }).catch(() => {});

    await supabase.from("backup_logs").insert({
      triggered_by: triggeredBy,
      status: "failed",
      target_email: settings.target_email,
      tables_included: settings.selected_tables,
      error_message: message,
      duration_ms: Date.now() - startedAt,
    }).catch(() => {});

    await sendFailureAlertEmail(settings.target_email, message);
    return { ok: false, status: "failed", error: message };
  }
}
