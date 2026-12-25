import { createFileRoute } from "@tanstack/react-router";
import {
  ArrowRight,
  CheckCircle2,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Send,
  ShieldCheck,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { PageHero, Reveal, SiteFooter, SiteHeader } from "@/components/site";
import { WhatsAppIcon } from "@/components/site/FloatingWhatsApp";
import { JsonLd } from "@/components/seo/JsonLd";
import { services } from "@/lib/services-data";
import { trackMetaLead, trackMetaSchedule } from "@/lib/meta-pixel/events";
import { ANALYTICS_EVENTS } from "@/lib/analytics-config";
import { track } from "@/lib/track";
import { buildAbsoluteUrl } from "@/lib/seo-inventory";
import { buildBreadcrumbSchema, buildWebPageSchema } from "@/lib/schema-engine";
import {
  buildDynamicWhatsAppUrl,
  buildMailHref,
  buildTelHref,
  useBrandSettings,
  useBusinessLocations,
} from "@/lib/seo-store";
import { useSiteSettings } from "@/lib/site-settings";
import { supabase } from "@/integrations/supabase/legacy-client";
import { toast } from "sonner";

export const Route = createFileRoute("/contact")({
  validateSearch: (search: Record<string, unknown>): { mode?: string; service?: string; challenge?: string } => {
    const result: { mode?: string; service?: string; challenge?: string } = {};
    if (typeof search["mode"] === "string") result.mode = search["mode"];
    if (typeof search["service"] === "string") result.service = search["service"];
    if (typeof search["challenge"] === "string") result.challenge = search["challenge"];
    return result;
  },
  head: () => {
    const title = "Contact AYMO — Talk About Your Business";
    const description =
      "Tell us about your business goals and current challenges. We'll provide practical recommendations on how to attract more customers, increase sales, and automate operations.";
    const canonical = buildAbsoluteUrl("/contact");
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { property: "og:url", content: canonical },
        { property: "og:image", content: buildAbsoluteUrl("/aymo-logo.png") },
        { name: "twitter:card", content: "summary_large_image" },
      ],
      links: [{ rel: "canonical", href: canonical }],
    };
  },
  component: ContactPage,
});

const challengeOptions = [
  "Get more customers",
  "Increase sales & conversions",
  "Improve online visibility (Google & SEO)",
  "Automate business operations & reduce manual work",
  "Build a new website or online store",
  "Develop custom software / CRM / ERP",
  "Other growth challenge",
];

const timelineOptions = [
  "Immediately (Within 1–2 weeks)",
  "Within 1 month",
  "Within 2–3 months",
  "Planning for next quarter",
];

function useLocalTime(timezone: string) {
  const [time, setTime] = useState("--:--");
  useEffect(() => {
    const tick = () =>
      setTime(new Date().toLocaleTimeString("en-GB", { timeZone: timezone, hour: "2-digit", minute: "2-digit" }));
    tick();
    const id = setInterval(tick, 30000);
    return () => clearInterval(id);
  }, [timezone]);
  return time;
}

function ContactPage() {
  const { mode, service, challenge: initialChallenge } = Route.useSearch();
  const preselectedService = services.find((s) => s.slug === service)?.title;
  const { brand } = useBrandSettings();
  const { settings } = useSiteSettings();
  const { locations: verifiedLocations } = useBusinessLocations({ onlyVerified: true });

  const primaryPhone = brand.business_phone?.trim() || settings.phone_primary?.trim() || "";
  const secondaryPhone =
    String(brand.organization_schema?.["secondary_phone"] ?? "").trim() ||
    settings.phone_secondary?.trim() ||
    "";
  const businessEmail = brand.business_email?.trim() || settings.email?.trim() || "";
  const waNumber = brand.whatsapp_number?.trim() || settings.whatsapp_number?.trim() || "";
  const waGreeting =
    String(brand.organization_schema?.["whatsapp_message"] ?? "").trim() ||
    settings.whatsapp_message?.trim() ||
    "Hi AYMO Digital, I would like to discuss my business growth.";
  const locationsSummary =
    String(brand.organization_schema?.["locations_summary"] ?? "").trim() ||
    brand.primary_address?.trim() ||
    settings.locations?.trim() ||
    "";

  const isBooking = mode === "booking";
  const isQuote = mode === "quote";

  const contactMethods = [
    waNumber
      ? {
          icon: "whatsapp" as const,
          label: "Direct WhatsApp",
          value: primaryPhone || `+${waNumber.replace(/[^\d]/g, "")}`,
          detail: "Fastest response during working hours",
          href: buildDynamicWhatsAppUrl(waNumber, waGreeting),
        }
      : null,
    primaryPhone
      ? {
          icon: "phone" as const,
          label: "Primary Desk",
          value: primaryPhone,
          detail: "Call directly to discuss your project",
          href: buildTelHref(primaryPhone),
        }
      : null,
    secondaryPhone
      ? {
          icon: "phone" as const,
          label: "International Desk",
          value: secondaryPhone,
          detail: "UK & international client line",
          href: buildTelHref(secondaryPhone),
        }
      : null,
    businessEmail
      ? {
          icon: "mail" as const,
          label: "Email Proposals",
          value: businessEmail,
          detail: "Replies within one business day",
          href: buildMailHref(businessEmail),
        }
      : null,
  ].filter((m): m is NonNullable<typeof m> => Boolean(m && m.href));

  const allChallengeOptions =
    preselectedService && !challengeOptions.includes(preselectedService)
      ? [preselectedService, ...challengeOptions]
      : initialChallenge && !challengeOptions.includes(initialChallenge)
        ? [initialChallenge, ...challengeOptions]
        : challengeOptions;

  const [submitted, setSubmitted] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    name: "",
    businessEmail: "",
    phone: "",
    companyName: "",
    website: "",
    country: "",
    selectedChallenge: initialChallenge || preselectedService || challengeOptions[0],
    businessGoals: "",
    budget: "",
    timeline: timelineOptions[0],
    additionalDetails: "",
  });

  const karachiTime = useLocalTime("Asia/Karachi");
  const londonTime = useLocalTime("Europe/London");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError(null);

    const fullMessage = [
      formData.companyName ? `Company: ${formData.companyName}` : "",
      formData.website ? `Website: ${formData.website}` : "",
      formData.country ? `Country: ${formData.country}` : "",
      `Challenge/Priority: ${formData.selectedChallenge}`,
      formData.businessGoals ? `Goals: ${formData.businessGoals}` : "",
      formData.budget ? `Budget: ${formData.budget}` : "",
      formData.timeline ? `Timeline: ${formData.timeline}` : "",
      formData.additionalDetails ? `Notes: ${formData.additionalDetails}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    try {
      const errors: string[] = [];

      // 1. If booking mode, save directly into bookings table so Admin → Bookings shows it
      if (isBooking) {
        const { error: bookErr } = await supabase.from("bookings").insert({
          name: formData.name.trim(),
          email: formData.businessEmail.trim().toLowerCase(),
          phone: formData.phone.trim() || null,
          company: formData.companyName.trim() || null,
          service: formData.selectedChallenge,
          notes: fullMessage,
          status: "pending",
        });
        if (bookErr) errors.push(`bookings: ${bookErr.message}`);
      }

      // 2. Inbound messages table
      const { error: msgErr } = await supabase.from("contact_messages").insert({
        name: formData.name.trim(),
        email: formData.businessEmail.trim().toLowerCase(),
        subject: `${isBooking ? "Booking" : isQuote ? "Quote" : "Consultation"}: ${formData.selectedChallenge}`,
        message: fullMessage,
      });
      if (msgErr) errors.push(`messages: ${msgErr.message}`);

      // 3. Quote requests table
      const { error: quoteErr } = await supabase.from("quote_requests").insert({
        name: formData.name.trim(),
        email: formData.businessEmail.trim().toLowerCase(),
        phone: formData.phone.trim() || null,
        company: formData.companyName.trim() || null,
        service: formData.selectedChallenge,
        budget: formData.budget || null,
        timeline: formData.timeline || null,
        message: fullMessage,
        status: "new",
      });
      if (quoteErr) errors.push(`quotes: ${quoteErr.message}`);

      // 4. Leads CRM table
      const { error: leadErr } = await supabase.from("leads").insert({
        name: formData.name.trim(),
        email: formData.businessEmail.trim().toLowerCase(),
        phone: formData.phone.trim() || null,
        company: formData.companyName.trim() || null,
        service: formData.selectedChallenge,
        source: isBooking ? "website_booking_form" : "website_contact_form",
        stage: "new",
        priority: isBooking ? "high" : "medium",
        notes: fullMessage,
      });
      if (leadErr) errors.push(`leads: ${leadErr.message}`);

      const expectedCount = isBooking ? 4 : 3;
      if (errors.length === expectedCount) {
        throw new Error(errors[0] || "Could not save your request.");
      }
      if (errors.length > 0) {
        console.warn("Partial contact save:", errors);
      }

      const userData = {
        email: formData.businessEmail.trim().toLowerCase(),
        phone: formData.phone.trim() || undefined,
        name: formData.name.trim() || undefined,
      };
      if (isBooking) {
        track(
          ANALYTICS_EVENTS.BOOKING_SUBMIT,
          { service: formData.selectedChallenge, mode: "booking" },
          { beacon: true },
        );
        trackMetaSchedule({
          source: "website_booking_form",
          serviceName: formData.selectedChallenge,
          userData,
        });
      } else {
        track(
          isQuote ? ANALYTICS_EVENTS.QUOTE_SUBMIT : ANALYTICS_EVENTS.CONTACT_SUBMIT,
          { service: formData.selectedChallenge, mode: isQuote ? "quote" : "contact" },
          { beacon: true },
        );
        trackMetaLead({
          leadSource: "website_contact_form",
          serviceName: formData.selectedChallenge,
          userData,
        });
      }

      setSubmitted(true);
      toast.success(isBooking ? "Booking request received!" : "Request submitted!");
      window.scrollTo({ top: 320, behavior: "smooth" });
    } catch (err) {
      console.error("Submission failed:", err);
      const msg =
        err instanceof Error && err.message.includes("not configured")
          ? "Database is not connected on this preview yet. Please contact us directly on WhatsApp or try again shortly."
          : "We couldn't save your request right now. Please try again or reach us directly on WhatsApp.";
      setSubmitError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappMessage = encodeURIComponent(
    `Hi Moez & Malaika! I submitted a ${isBooking ? "booking" : isQuote ? "quote" : "consultation"} request for ${formData.companyName || formData.name}.\n\n` +
      `Name: ${formData.name}\n` +
      `Email: ${formData.businessEmail}\n` +
      `Phone: ${formData.phone || "Not specified"}\n` +
      `Country: ${formData.country || "Not specified"}\n` +
      `Main Priority: ${formData.selectedChallenge}\n` +
      `Desired Goal: ${formData.businessGoals || "Discuss on call"}`,
  );

  const schemas = [
    buildWebPageSchema({
      path: "/contact",
      title: "Contact AYMO — Talk About Your Business",
      description:
        "Share your business goals and current challenges to request a consultation or project proposal.",
      type: "ContactPage",
    }),
    buildBreadcrumbSchema([
      { name: "Home", path: "/" },
      { name: "Contact", path: "/contact" },
    ]),
  ];

  const formHeading = isBooking
    ? "Book Your Discovery Call"
    : isQuote
      ? "Request a Project Quote"
      : "Send Your Enquiry";
  const formSubheading = isBooking
    ? "Fill in your details once and we will confirm your discovery call quickly."
    : isQuote
      ? "Share your requirements below and we will reply with a clear written estimate."
      : "One quick step — share your goals and we will get back to you within one business day.";

  return (
    <main className="overflow-x-clip bg-transparent text-foreground">
      <JsonLd data={schemas} />
      <SiteHeader />

      <PageHero
        eyebrow="Start With Clarity"
        title="Talk About"
        highlight="Your Business."
        text="Tell us about where your business is today and where you want to go. We'll help identify practical ways to move forward with a clear written plan."
      />

      <section className="page-shell grid gap-10 py-16 lg:grid-cols-[0.95fr_1.4fr] lg:items-start">
        {/* Left Column: Dynamic Direct Contact & Timezones */}
        <Reveal className="space-y-6">
          <div className="rounded-2xl border border-border bg-card p-6 shadow-soft sm:p-7">
            <h2 className="font-display text-lg font-extrabold text-foreground">
              Direct Contact Channels
            </h2>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              Prefer an immediate conversation? Reach our team directly.
            </p>

            <div className="mt-5 space-y-3">
              {contactMethods.length > 0 ? (
                contactMethods.map((m) => {
                  const isWa = m.icon === "whatsapp";
                  return (
                    <a
                      key={m.label}
                      href={m.href}
                      target={m.href.startsWith("http") ? "_blank" : undefined}
                      rel={m.href.startsWith("http") ? "noopener noreferrer" : undefined}
                      className="flex items-start gap-3.5 rounded-xl border border-border/80 bg-background/90 p-4 transition-all hover:-translate-y-0.5 hover:border-primary/50"
                    >
                      <span
                        className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${
                          isWa
                            ? "bg-[#25D366] text-white shadow-sm"
                            : "bg-primary/10 text-primary"
                        }`}
                      >
                        {isWa ? (
                          <WhatsAppIcon className="size-5" />
                        ) : m.icon === "mail" ? (
                          <Mail className="size-4" />
                        ) : (
                          <Phone className="size-4" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                            {m.label}
                          </span>
                          <ArrowRight className="size-3 text-muted-foreground" />
                        </div>
                        <strong className="block truncate text-sm text-foreground">{m.value}</strong>
                        <span className="text-xs text-muted-foreground">{m.detail}</span>
                      </div>
                    </a>
                  );
                })
              ) : (
                <div className="rounded-lg border border-border/80 bg-background p-4 text-xs leading-6 text-muted-foreground">
                  Use the form on this page to reach our team directly. Phone, email, and WhatsApp channels appear here automatically from Admin Settings.
                </div>
              )}
            </div>

            {(locationsSummary || verifiedLocations.length > 0) && (
              <div className="mt-5 border-t border-border/60 pt-4">
                <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  <MapPin className="size-3 text-primary" /> Locations
                </div>
                {locationsSummary && (
                  <p className="mt-1.5 text-xs leading-5 text-foreground/90">{locationsSummary}</p>
                )}
                {verifiedLocations.length > 0 && (
                  <ul className="mt-2 space-y-1.5 text-xs text-muted-foreground">
                    {verifiedLocations.map((loc) => (
                      <li key={loc.id}>
                        <strong className="text-foreground">{loc.name}</strong>
                        {loc.verified_address ? ` — ${loc.verified_address}` : loc.city ? ` — ${loc.city}` : ""}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          {/* Operating Timezones */}
          <div className="rounded-2xl border border-border bg-card p-6 shadow-soft">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-foreground">Client Timezones</span>
              <span className="text-xs text-muted-foreground">Live Time</span>
            </div>
            <div className="mt-3 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <MapPin className="size-3 text-primary" /> Islamabad / Karachi (PKT)
                </span>
                <strong className="font-display text-foreground">{karachiTime}</strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <MapPin className="size-3 text-primary" /> UK / Europe Hours (GMT)
                </span>
                <strong className="font-display text-foreground">{londonTime}</strong>
              </div>
            </div>
          </div>

          {/* Consultation Promise */}
          <div className="rounded-2xl bg-results p-6 text-results-foreground shadow-soft">
            <div className="flex items-center gap-2">
              <ShieldCheck className="size-5 text-highlight" />
              <h3 className="font-display text-base font-extrabold">The AYMO Consultation Guarantee</h3>
            </div>
            <ul className="mt-4 space-y-2.5 text-xs leading-5 text-results-muted">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-highlight" />
                <span>Zero sales pressure — if we cannot meaningfully help, we will tell you directly.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-highlight" />
                <span>Direct access to Founder Moez Rehman and Partner Malaika Jahangir on your initial review.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-highlight" />
                <span>Strict confidentiality and non-disclosure for all business information shared.</span>
              </li>
            </ul>
          </div>
        </Reveal>

        {/* Right Column: Single-Step Consultation Form */}
        <Reveal delay={100}>
          <div className="rounded-2xl border border-border bg-card p-6 shadow-soft sm:p-9">
            {submitted ? (
              <div className="py-8 text-center">
                <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 shadow-sm">
                  <CheckCircle2 className="size-8" />
                </span>
                <p className="mt-4 text-xs font-bold uppercase tracking-wider text-primary">
                  Request Received
                </p>
                <h2 className="mt-2 font-display text-2xl font-extrabold sm:text-3xl">
                  Thank you, {formData.name.split(" ")[0]}!
                </h2>
                <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-muted-foreground">
                  Our team has received your details for <strong>{formData.companyName || "your business"}</strong>. We review every submission personally and respond within one business day.
                </p>

                {waNumber && (
                  <div className="mx-auto mt-8 max-w-md rounded-xl border border-[#25D366]/30 bg-[#25D366]/8 p-6 text-left">
                    <div className="flex items-center gap-2 text-[#16a34a]">
                      <WhatsAppIcon className="size-5" />
                      <strong className="text-sm font-extrabold">Want an instant response?</strong>
                    </div>
                    <p className="mt-2 text-xs leading-5 text-muted-foreground">
                      Open a pre-filled WhatsApp chat directly with our team right now.
                    </p>
                    <Button
                      asChild
                      className="mt-4 w-full bg-[#25D366] text-white hover:bg-[#1fb858]"
                    >
                      <a
                        href={`https://wa.me/${waNumber.replace(/[^\d]/g, "")}?text=${whatsappMessage}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Send on WhatsApp Now <ArrowRight className="size-4" />
                      </a>
                    </Button>
                  </div>
                )}

                <div className="mt-8 border-t border-border/60 pt-6">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setSubmitted(false)}
                  >
                    Send Another Message
                  </Button>
                </div>
              </div>
            ) : (
              <div>
                <div className="border-b border-border/60 pb-5">
                  <h2 className="font-display text-xl font-extrabold text-foreground sm:text-2xl">
                    {formHeading}
                  </h2>
                  <p className="mt-1 text-xs leading-5 text-muted-foreground">
                    {formSubheading}
                  </p>
                </div>

                <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block">
                      <span className="mb-1.5 block text-xs font-bold">Full Name *</span>
                      <input
                        required
                        type="text"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="e.g. Sarah Jenkins"
                        className="w-full rounded-lg border border-input bg-background px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring"
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1.5 block text-xs font-bold">Business Email *</span>
                      <input
                        required
                        type="email"
                        value={formData.businessEmail}
                        onChange={(e) => setFormData({ ...formData, businessEmail: e.target.value })}
                        placeholder="you@company.com"
                        className="w-full rounded-lg border border-input bg-background px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring"
                      />
                    </label>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block">
                      <span className="mb-1.5 block text-xs font-bold">Phone / WhatsApp *</span>
                      <input
                        required
                        type="tel"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        placeholder="+92 3XX XXXXXXX or +44 7XXX XXXXXX"
                        className="w-full rounded-lg border border-input bg-background px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring"
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1.5 block text-xs font-bold">Company Name *</span>
                      <input
                        required
                        type="text"
                        value={formData.companyName}
                        onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                        placeholder="Your Company Ltd"
                        className="w-full rounded-lg border border-input bg-background px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring"
                      />
                    </label>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block">
                      <span className="mb-1.5 block text-xs font-bold">Service / Main Priority *</span>
                      <select
                        required
                        value={formData.selectedChallenge}
                        onChange={(e) => setFormData({ ...formData, selectedChallenge: e.target.value })}
                        className="w-full rounded-lg border border-input bg-background px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring"
                      >
                        {allChallengeOptions.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block">
                      <span className="mb-1.5 block text-xs font-bold">Country / City (Optional)</span>
                      <input
                        type="text"
                        value={formData.country}
                        onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                        placeholder="Pakistan, UK, UAE, USA..."
                        className="w-full rounded-lg border border-input bg-background px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring"
                      />
                    </label>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block">
                      <span className="mb-1.5 block text-xs font-bold">Preferred Timeline</span>
                      <select
                        value={formData.timeline}
                        onChange={(e) => setFormData({ ...formData, timeline: e.target.value })}
                        className="w-full rounded-lg border border-input bg-background px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring"
                      >
                        {timelineOptions.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block">
                      <span className="mb-1.5 block text-xs font-bold">Website URL (Optional)</span>
                      <input
                        type="url"
                        value={formData.website}
                        onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                        placeholder="https://yourcompany.com"
                        className="w-full rounded-lg border border-input bg-background px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring"
                      />
                    </label>
                  </div>

                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold">Project Goals &amp; Details *</span>
                    <textarea
                      required
                      rows={4}
                      value={formData.businessGoals}
                      onChange={(e) => setFormData({ ...formData, businessGoals: e.target.value })}
                      placeholder="Tell us what you want to achieve, any tools you use, or questions for our team..."
                      className="w-full resize-y rounded-lg border border-input bg-background p-3.5 text-sm outline-none focus:ring-2 focus:ring-ring"
                    />
                  </label>

                  {submitError && (
                    <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs font-semibold text-red-700">
                      {submitError}
                    </div>
                  )}

                  <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center">
                    <Button
                      type="submit"
                      variant="hero"
                      size="lg"
                      className="w-full sm:flex-1"
                      disabled={submitting}
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="size-4 animate-spin" /> Submitting...
                        </>
                      ) : (
                        <>
                          {isBooking
                            ? "Book Consultation"
                            : isQuote
                              ? "Request Quote"
                              : "Submit Request"}{" "}
                          <Send className="size-4" />
                        </>
                      )}
                    </Button>

                    {waNumber && (
                      <a
                        href={buildDynamicWhatsAppUrl(waNumber, waGreeting)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#25D366] px-5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#1fb858] sm:w-auto"
                      >
                        <WhatsAppIcon className="size-4" />
                        <span>Chat on WhatsApp</span>
                      </a>
                    )}
                  </div>
                </form>
              </div>
            )}
          </div>
        </Reveal>
      </section>

      <SiteFooter />
    </main>
  );
}
