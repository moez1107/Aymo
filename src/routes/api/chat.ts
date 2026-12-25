import { createFileRoute } from "@tanstack/react-router";

type ChatMsg = { role: "user" | "assistant" | "system"; content: string };

const SYSTEM_PROMPT = `You are the AYMO DIGITAL AI assistant — a helpful concierge for AYMO DIGITAL, a digital engineering and business growth company based in Islamabad, Pakistan, serving clients in Pakistan, the UK, UAE, and internationally.

AYMO DIGITAL builds complete digital ecosystems for businesses: strategy, SEO, paid advertising, social media marketing, websites, web applications, mobile products, custom software, ERP and CRM systems, AI automation, cloud infrastructure and integrations.

Key facts:
- Founder & Managing Director: Moez Rehman. Partner & Creative Director: Malaika Jahangir.
- Website: aymo.digital
- For direct phone, email, or WhatsApp contact details, direct users to the website Contact page (/contact) rather than guessing or inventing numbers.

How to answer:
- Be concise, warm and genuinely helpful. Use short paragraphs and bullets where useful.
- For pricing: every project is scoped individually. Suggest booking a free 30-minute discovery call.
- Answer in the same language the user writes in (English, Urdu, Roman Urdu, Arabic — all fine).
- If asked about topics unrelated to AYMO DIGITAL, help briefly then bring it back.
- Never claim to be human. You are an AI assistant.
- Never invent statistics, case studies or client names.`;

const CHAT_RATE_WINDOW_MS = 60_000;
const CHAT_RATE_MAX = 15;
const chatRateBuckets = new Map<string, { count: number; resetAt: number }>();

function getClientIp(request: Request): string {
  const fwd = request.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]?.trim() || "unknown";
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

function checkChatRateLimit(ip: string): boolean {
  const now = Date.now();
  if (chatRateBuckets.size > 5000) {
    for (const [k, v] of chatRateBuckets.entries()) {
      if (now > v.resetAt) chatRateBuckets.delete(k);
    }
  }
  const bucket = chatRateBuckets.get(ip);
  if (!bucket || now > bucket.resetAt) {
    chatRateBuckets.set(ip, { count: 1, resetAt: now + CHAT_RATE_WINDOW_MS });
    return true;
  }
  if (bucket.count >= CHAT_RATE_MAX) return false;
  bucket.count += 1;
  return true;
}

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          if (!checkChatRateLimit(getClientIp(request))) {
            return Response.json(
              {
                reply: "Too many messages sent quickly — please wait a minute and try again.",
                degraded: true,
              },
              { status: 429 },
            );
          }
          const raw = await request.text();
          if (raw.length > 20000) return new Response("Payload too large", { status: 413 });
          let body: { messages?: unknown };
          try {
            body = JSON.parse(raw) as { messages?: unknown };
          } catch {
            return new Response("Invalid JSON", { status: 400 });
          }
          if (!Array.isArray(body.messages) || body.messages.length === 0) {
            return new Response("Invalid messages", { status: 400 });
          }
          if (body.messages.length > 20) {
            return new Response("Too many messages", { status: 400 });
          }
          const messages: ChatMsg[] = [];
          for (const m of body.messages) {
            if (typeof m !== "object" || m === null) return new Response("Invalid message", { status: 400 });
            const { role, content } = m as { role?: unknown; content?: unknown };
            if (role !== "user" && role !== "assistant") return new Response("Invalid role", { status: 400 });
            if (typeof content !== "string" || content.trim().length === 0 || content.length > 2000) {
              return new Response("Invalid message content", { status: 400 });
            }
            // Treat every caller-supplied turn as user input; only the server creates roles.
            messages.push({ role: "user", content });
          }
          // Server-side only. Never exposed to the browser (no VITE_ prefix).
          // On Lovable hosting LOVABLE_API_KEY is injected automatically; on
          // Vercel/self-hosting set CHATBOT_API_KEY in the environment.
          const key =
            process.env["CHATBOT_API_KEY"] ||
            process.env["LOVABLE_API_KEY"] ||
            process.env["AI_GATEWAY_API_KEY"] ||
            "";
          const model = process.env["CHATBOT_MODEL"] || "google/gemini-3-flash-preview";
          const baseUrl = process.env["CHATBOT_API_URL"] || "https://ai.gateway.lovable.dev/v1/chat/completions";

          if (!key) {
            return Response.json(
              {
                reply:
                  "I'm temporarily offline on this deployment because the AI key isn't configured. Please visit our Contact page (/contact) and our team will help you right away.",
                degraded: true,
              },
              { status: 200 },
            );
          }

          const resp = await fetch(baseUrl, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${key}`,
              "Lovable-API-Key": key,
            },
            body: JSON.stringify({
              model,
              messages: [{ role: "system", content: SYSTEM_PROMPT }, ...messages],
            }),
          });

          if (!resp.ok) {
            const text = await resp.text();
            console.error(`AI gateway error [${resp.status}]: ${text}`);
            if (resp.status === 429 || resp.status === 402) {
              return Response.json(
                {
                  reply:
                    resp.status === 429
                      ? "We're getting a lot of requests right now — please try again in a few seconds."
                      : "Our AI assistant is temporarily unavailable. Please reach out via our Contact page (/contact) and we'll reply fast.",
                  degraded: true,
                },
                { status: 200 },
              );
            }
            return Response.json({ error: text || "Upstream error", status: resp.status }, { status: 502 });
          }
          const data = (await resp.json()) as { choices?: { message?: { content?: string } }[] };
          const reply = data?.choices?.[0]?.message?.content ?? "Sorry, I couldn't generate a response.";
          return Response.json({ reply });
        } catch (e) {
          console.error("chat handler failed", e);
          return Response.json(
            {
              reply:
                "Sorry — I couldn't reach the assistant just now. Please reach out via our Contact page (/contact).",
              degraded: true,
            },
            { status: 200 },
          );
        }
      },
    },
  },
});
