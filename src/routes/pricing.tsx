import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHero, Reveal, SiteFooter, SiteHeader } from "@/components/site";
import { WhatsAppIcon } from "@/components/site/FloatingWhatsApp";
import { JsonLd } from "@/components/seo/JsonLd";
import { services } from "@/lib/services-data";
import { buildAbsoluteUrl } from "@/lib/seo-inventory";
import { buildBreadcrumbSchema, buildWebPageSchema } from "@/lib/schema-engine";
import { buildDynamicWhatsAppUrl, useBrandSettings } from "@/lib/seo-store";
import { useSiteSettings } from "@/lib/site-settings";

export const Route = createFileRoute("/pricing")({
  head: () => {
    const title = "Request Custom Pricing on WhatsApp | AYMO DIGITAL";
    const description =
      "Every business project is scoped individually. Select any AYMO DIGITAL service to get instant custom pricing and timelines directly on WhatsApp.";
    const canonical = buildAbsoluteUrl("/pricing");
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
  component: WhatsAppQuotesPage,
});

function WhatsAppQuotesPage() {
  const { brand } = useBrandSettings();
  const { settings } = useSiteSettings();
  const waNumber = brand.whatsapp_number?.trim() || settings.whatsapp_number?.trim() || "";

  const schemas = [
    buildWebPageSchema({
      path: "/pricing",
      title: "Request Custom Pricing on WhatsApp | AYMO DIGITAL",
      description:
        "Select any service to receive a tailored quotation directly on WhatsApp.",
      type: "WebPage",
    }),
    buildBreadcrumbSchema([
      { name: "Home", path: "/" },
      { name: "Custom Quotes", path: "/pricing" },
    ]),
  ];

  return (
    <main className="overflow-x-clip bg-transparent text-foreground">
      <JsonLd data={schemas} />
      <SiteHeader />

      <PageHero
        eyebrow="Direct WhatsApp Quotes"
        title="Custom Pricing Tailored"
        highlight="On WhatsApp."
        text="We quote every project based on your exact goals, features, and timeline. Tap any service below to open WhatsApp with its full details pre-filled."
      />

      <section className="page-shell py-14">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {services.map((service, idx) => {
            const points = service.deliverables.slice(0, 4);
            const message = [
              `Hi AYMO Digital! I would like pricing for *${service.title}*.`,
              "",
              service.summary,
              "",
              "Included highlights:",
              ...points.map((p) => `• ${p}`),
              "",
              `Timeline: ${service.turnaround}`,
            ].join("\n");
            const waUrl = buildDynamicWhatsAppUrl(waNumber, message);

            return (
              <Reveal key={service.slug} delay={(idx % 3) * 60}>
                <article className="flex h-full flex-col rounded-2xl border border-border bg-card p-6 shadow-soft">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
                    {service.categoryName}
                  </span>
                  <h2 className="mt-2 font-display text-xl font-extrabold text-foreground">
                    {service.title}
                  </h2>
                  <p className="mt-2 text-xs leading-5 text-muted-foreground">
                    {service.summary}
                  </p>
                  <div className="mt-4 flex-1 space-y-2 border-t border-border/60 pt-4">
                    {points.map((pt) => (
                      <div key={pt} className="flex items-start gap-2 text-xs text-muted-foreground">
                        <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-primary" />
                        <span>{pt}</span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-5 flex flex-col gap-2">
                    {waUrl && (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-full bg-[#25D366] px-4 text-xs font-extrabold text-white shadow-sm transition-colors hover:bg-[#1fb858]"
                      >
                        <WhatsAppIcon className="size-4" />
                        <span>Get Price on WhatsApp</span>
                      </a>
                    )}
                    <Button asChild variant="outline" size="sm" className="w-full">
                      <Link to="/services/$service" params={{ service: service.slug }}>
                        View Service Details <ArrowRight className="size-3.5" />
                      </Link>
                    </Button>
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
