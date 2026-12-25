/**
 * src/lib/use-email.ts
 *
 * Client-side helpers for sending emails via /api/send-email.
 * All calls go server-side; the RESEND_API_KEY never reaches the browser.
 * Includes the current Supabase access token for server-side authorization.
 */
import { BRAND } from "@/lib/brand";
import { supabase } from "@/integrations/supabase/client";

export interface SendEmailOptions {
  to: string | string[];
  toName?: string;
  subject: string;
  html: string;
  text?: string;
  replyTo?: string;
}

export interface SendEmailResult {
  ok: boolean;
  id?: string;
  error?: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// ---------------------------------------------------------------------------
// Core send function
// ---------------------------------------------------------------------------

export async function sendEmail(opts: SendEmailOptions): Promise<SendEmailResult> {
  try {
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    const resp = await fetch("/api/send-email", {
      method: "POST",
      headers,
      body: JSON.stringify(opts),
    });
    const data = (await resp.json()) as SendEmailResult;
    return data;
  } catch (err) {
    console.error("[use-email] fetch failed", err);
    return { ok: false, error: "Network error — could not reach email service." };
  }
}

// ---------------------------------------------------------------------------
// Template renderer — escapes values and replaces {{variable}} placeholders
// ---------------------------------------------------------------------------

export function renderTemplate(
  template: string,
  vars: Record<string, string>
): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) =>
    key in vars ? escapeHtml(vars[key] ?? "") : `{{${key}}}`
  );
}

// ---------------------------------------------------------------------------
// Pre-built email senders for common events
// ---------------------------------------------------------------------------

/** Welcome email for a new client */
export async function sendWelcomeClient(opts: {
  to: string;
  name: string;
  amId: string;
  portalUrl?: string;
}) {
  const portalUrl = opts.portalUrl ?? `${BRAND.url}/clients`;
  const html = renderTemplate(
    `<div style="font-family:sans-serif;max-width:600px;margin:0 auto;">
      <h2 style="color:#1a1a1a;">Welcome to ${BRAND.name}, {{name}}!</h2>
      <p>Your client portal is ready. Click the button below to sign in.</p>
      <a href="{{portal_url}}" style="display:inline-block;background:#6366f1;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:700;margin:16px 0;">
        Sign In to Portal
      </a>
      <p style="color:#666;font-size:14px;">Your Client ID: <strong>{{am_id}}</strong></p>
      <hr style="border:none;border-top:1px solid #eee;margin:24px 0;" />
      <p style="color:#999;font-size:12px;">${BRAND.name} &mdash; aymo.digital</p>
    </div>`,
    { name: opts.name, portal_url: portalUrl, am_id: opts.amId }
  );
  return sendEmail({
    to: opts.to,
    toName: opts.name,
    subject: `Welcome to ${BRAND.name}, ${opts.name}!`,
    html,
    text: `Welcome, ${opts.name}! Your portal: ${portalUrl}. Your Client ID: ${opts.amId}`,
  });
}

/** Welcome email for a new staff member */
export async function sendWelcomeStaff(opts: {
  to: string;
  name: string;
  amId: string;
  portalUrl?: string;
}) {
  const portalUrl = opts.portalUrl ?? `${BRAND.url}/staff`;
  const html = renderTemplate(
    `<div style="font-family:sans-serif;max-width:600px;margin:0 auto;">
      <h2 style="color:#1a1a1a;">Welcome to the ${BRAND.name} Team, {{name}}!</h2>
      <p>Your team portal is now active. Sign in to access your tasks, projects, and team messages.</p>
      <a href="{{portal_url}}" style="display:inline-block;background:#6366f1;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:700;margin:16px 0;">
        Sign In to Team Portal
      </a>
      <p style="color:#666;font-size:14px;">Your Staff ID: <strong>{{am_id}}</strong></p>
      <hr style="border:none;border-top:1px solid #eee;margin:24px 0;" />
      <p style="color:#999;font-size:12px;">${BRAND.name} &mdash; aymo.digital</p>
    </div>`,
    { name: opts.name, portal_url: portalUrl, am_id: opts.amId }
  );
  return sendEmail({
    to: opts.to,
    toName: opts.name,
    subject: `Welcome to the ${BRAND.name} Team, ${opts.name}!`,
    html,
    text: `Welcome, ${opts.name}! Your team portal: ${portalUrl}. Your Staff ID: ${opts.amId}`,
  });
}

/** Invoice notification */
export async function sendInvoiceEmail(opts: {
  to: string;
  name: string;
  invoiceNumber: string;
  amount: string;
  invoiceUrl: string;
}) {
  const html = renderTemplate(
    `<div style="font-family:sans-serif;max-width:600px;margin:0 auto;">
      <h2 style="color:#1a1a1a;">Invoice #{{invoice_number}} Ready</h2>
      <p>Hi {{name}},</p>
      <p>Your invoice for <strong>{{amount}}</strong> is ready to view.</p>
      <a href="{{invoice_url}}" style="display:inline-block;background:#6366f1;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:700;margin:16px 0;">
        View Invoice
      </a>
      <p style="color:#999;font-size:12px;margin-top:24px;">${BRAND.name} &mdash; aymo.digital</p>
    </div>`,
    { name: opts.name, invoice_number: opts.invoiceNumber, amount: opts.amount, invoice_url: opts.invoiceUrl }
  );
  return sendEmail({
    to: opts.to,
    toName: opts.name,
    subject: `Invoice #${opts.invoiceNumber} — ${BRAND.name}`,
    html,
    text: `Hi ${opts.name}, Invoice #${opts.invoiceNumber} for ${opts.amount} is ready: ${opts.invoiceUrl}`,
  });
}

/** Project update notification */
export async function sendProjectUpdateEmail(opts: {
  to: string;
  name: string;
  projectName: string;
  updateMessage: string;
}) {
  const html = renderTemplate(
    `<div style="font-family:sans-serif;max-width:600px;margin:0 auto;">
      <h2 style="color:#1a1a1a;">Update on {{project_name}}</h2>
      <p>Hi {{name}},</p>
      <p>{{update_message}}</p>
      <a href="${BRAND.url}/clients/projects" style="display:inline-block;background:#6366f1;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:700;margin:16px 0;">
        View Project
      </a>
      <p style="color:#999;font-size:12px;margin-top:24px;">${BRAND.name} &mdash; aymo.digital</p>
    </div>`,
    { name: opts.name, project_name: opts.projectName, update_message: opts.updateMessage }
  );
  return sendEmail({
    to: opts.to,
    toName: opts.name,
    subject: `Update on ${opts.projectName} — ${BRAND.name}`,
    html,
    text: `Hi ${opts.name}, Update on ${opts.projectName}: ${opts.updateMessage}`,
  });
}

/** Support reply notification */
export async function sendSupportReplyEmail(opts: {
  to: string;
  name: string;
  ticketSubject: string;
  replyBody: string;
}) {
  const html = renderTemplate(
    `<div style="font-family:sans-serif;max-width:600px;margin:0 auto;">
      <h2 style="color:#1a1a1a;">Re: {{ticket_subject}}</h2>
      <p>Hi {{name}},</p>
      <div style="background:#f5f5f5;border-left:4px solid #6366f1;padding:16px;border-radius:4px;margin:16px 0;">
        {{reply_body}}
      </div>
      <a href="${BRAND.url}/clients/support" style="display:inline-block;background:#6366f1;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:700;margin:16px 0;">
        View Ticket
      </a>
      <p style="color:#999;font-size:12px;margin-top:24px;">${BRAND.name} Support &mdash; ${BRAND.contact.emailSupport}</p>
    </div>`,
    { name: opts.name, ticket_subject: opts.ticketSubject, reply_body: opts.replyBody }
  );
  return sendEmail({
    to: opts.to,
    toName: opts.name,
    subject: `Re: ${opts.ticketSubject}`,
    html,
    text: `Hi ${opts.name},\n\n${opts.replyBody}\n\n${BRAND.name} Support`,
    replyTo: BRAND.contact.emailSupport,
  });
}

/** Quote received confirmation */
export async function sendQuoteConfirmationEmail(opts: {
  to: string;
  name: string;
  reference: string;
}) {
  const html = renderTemplate(
    `<div style="font-family:sans-serif;max-width:600px;margin:0 auto;">
      <h2 style="color:#1a1a1a;">We received your quote request, {{name}}!</h2>
      <p>Thanks for reaching out to ${BRAND.name}. We've received your quote request and our team will get back to you within 24 hours.</p>
      <p style="color:#666;font-size:14px;">Reference: <strong>{{reference}}</strong></p>
      <p>In the meantime, feel free to explore our work or book a free discovery call.</p>
      <a href="${BRAND.url}/contact?mode=booking" style="display:inline-block;background:#6366f1;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:700;margin:16px 0;">
        Book a Discovery Call
      </a>
      <p style="color:#999;font-size:12px;margin-top:24px;">${BRAND.name} &mdash; ${BRAND.contact.emailGeneral} &mdash; ${BRAND.contact.phonePKDisplay}</p>
    </div>`,
    { name: opts.name, reference: opts.reference }
  );
  return sendEmail({
    to: opts.to,
    toName: opts.name,
    subject: `We received your quote request, ${opts.name}!`,
    html,
    text: `Hi ${opts.name}, Thanks! We received your quote request. Reference: ${opts.reference}. We'll reply within 24 hours.`,
    replyTo: BRAND.contact.emailGeneral,
  });
}
