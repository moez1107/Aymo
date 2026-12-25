import { createHash } from "node:crypto";
import {
  cleanMetaPayload,
  DEFAULT_META_PIXEL_ID,
  isValidMetaPixelId,
  type MetaEventName,
} from "./config";

const META_GRAPH_VERSION = "v21.0";

function sha256Normalized(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const clean = value.trim().toLowerCase();
  if (!clean) return undefined;
  return createHash("sha256").update(clean, "utf8").digest("hex");
}

function hashPhone(phone: string | undefined): string | undefined {
  if (!phone) return undefined;
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 7) return undefined;
  return createHash("sha256").update(digits, "utf8").digest("hex");
}

function splitName(fullName: string | undefined): { fn?: string; ln?: string } {
  if (!fullName) return {};
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return {};
  const fn = sha256Normalized(parts[0]);
  const ln = parts.length > 1 ? sha256Normalized(parts.slice(1).join(" ")) : undefined;
  return { ...(fn ? { fn } : {}), ...(ln ? { ln } : {}) };
}

export interface ServerCapiEventInput {
  eventName: MetaEventName;
  eventId: string;
  eventSourceUrl: string;
  clientIp?: string | undefined;
  userAgent?: string | undefined;
  fbp?: string | undefined;
  fbc?: string | undefined;
  customData?: Record<string, unknown> | undefined;
  userData?: {
    email?: string | undefined;
    phone?: string | undefined;
    name?: string | undefined;
  } | undefined;
}

/**
 * Sends a deduplicated server-side Conversions API (CAPI) event to Meta.
 * Gracefully no-ops when `META_CAPI_ACCESS_TOKEN` is not configured yet.
 * Enforces the exact same zero-value guard as the browser Pixel.
 */
export async function sendMetaCapiEvent(
  input: ServerCapiEventInput,
): Promise<{ ok: true; skipped?: boolean } | { ok: false; error: string }> {
  const token = process.env["META_CAPI_ACCESS_TOKEN"]?.trim();
  if (!token) {
    return { ok: true, skipped: true };
  }

  const rawPixelId =
    process.env["META_PIXEL_ID"]?.trim() ||
    process.env["VITE_META_PIXEL_ID"]?.trim() ||
    DEFAULT_META_PIXEL_ID;
  if (!isValidMetaPixelId(rawPixelId)) {
    return { ok: false, error: "Invalid META_PIXEL_ID." };
  }

  const { fn, ln } = splitName(input.userData?.name);
  const em = sha256Normalized(input.userData?.email);
  const ph = hashPhone(input.userData?.phone);

  const userDataPayload: Record<string, unknown> = {};
  if (input.clientIp) userDataPayload["client_ip_address"] = input.clientIp;
  if (input.userAgent) userDataPayload["client_user_agent"] = input.userAgent;
  if (input.fbp) userDataPayload["fbp"] = input.fbp;
  if (input.fbc) userDataPayload["fbc"] = input.fbc;
  if (em) userDataPayload["em"] = [em];
  if (ph) userDataPayload["ph"] = [ph];
  if (fn) userDataPayload["fn"] = [fn];
  if (ln) userDataPayload["ln"] = [ln];

  const customData = cleanMetaPayload(input.customData ?? {});

  const eventObj: Record<string, unknown> = {
    event_name: input.eventName,
    event_time: Math.floor(Date.now() / 1000),
    event_id: input.eventId,
    action_source: "website",
    event_source_url: input.eventSourceUrl,
    user_data: userDataPayload,
  };
  if (Object.keys(customData).length > 0) {
    eventObj["custom_data"] = customData;
  }

  const testEventCode = process.env["META_TEST_EVENT_CODE"]?.trim();
  const payload: Record<string, unknown> = { data: [eventObj] };
  if (testEventCode) payload["test_event_code"] = testEventCode;

  try {
    const endpoint = `https://graph.facebook.com/${META_GRAPH_VERSION}/${rawPixelId}/events?access_token=${encodeURIComponent(token)}`;
    const resp = await fetch(endpoint, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!resp.ok) {
      const text = await resp.text().catch(() => "");
      return { ok: false, error: text || `Meta CAPI HTTP ${resp.status}` };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Meta CAPI network error" };
  }
}
