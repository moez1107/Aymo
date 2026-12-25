import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import {
  META_CUSTOM_EVENTS,
  META_STANDARD_EVENTS,
  type MetaEventName,
} from "@/lib/meta-pixel/config";
import { sendMetaCapiEvent } from "@/lib/meta-pixel/capi.server";
import { extractClientIp } from "@/lib/admin-security.server";

const ALLOWED_EVENTS = new Set<string>([
  ...META_STANDARD_EVENTS,
  ...META_CUSTOM_EVENTS,
]);

const BodySchema = z.object({
  eventName: z.string().min(1).max(60),
  eventId: z.string().min(4).max(120),
  eventSourceUrl: z.string().url().max(600),
  fbp: z.string().max(160).optional(),
  fbc: z.string().max(260).optional(),
  customData: z.record(z.unknown()).optional(),
  userData: z
    .object({
      email: z.string().email().max(255).optional(),
      phone: z.string().max(40).optional(),
      name: z.string().max(120).optional(),
    })
    .optional(),
});

// Lightweight per-IP rate limit (max 60 events / minute)
const rateMap = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const cur = rateMap.get(ip);
  if (!cur || cur.resetAt <= now) {
    rateMap.set(ip, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (cur.count >= 60) return false;
  cur.count += 1;
  return true;
}

export const Route = createFileRoute("/api/meta/event")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const ip = extractClientIp(request);
        if (!checkRateLimit(ip)) {
          return Response.json({ ok: false, error: "Rate limited" }, { status: 429 });
        }

        let raw: unknown;
        try {
          raw = await request.json();
        } catch {
          return Response.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
        }

        const parsed = BodySchema.safeParse(raw);
        if (!parsed.success || !ALLOWED_EVENTS.has(parsed.data.eventName)) {
          return Response.json({ ok: false, error: "Invalid event payload" }, { status: 400 });
        }

        const result = await sendMetaCapiEvent({
          eventName: parsed.data.eventName as MetaEventName,
          eventId: parsed.data.eventId,
          eventSourceUrl: parsed.data.eventSourceUrl,
          clientIp: ip,
          userAgent: request.headers.get("user-agent") || undefined,
          fbp: parsed.data.fbp,
          fbc: parsed.data.fbc,
          customData: parsed.data.customData,
          userData: parsed.data.userData,
        });

        return Response.json(result, {
          status: result.ok ? 200 : 502,
          headers: { "cache-control": "no-store" },
        });
      },
    },
  },
});
