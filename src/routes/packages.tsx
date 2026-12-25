import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHero, Reveal, SiteFooter, SiteHeader } from "@/components/site";
import { WhatsAppIcon } from "@/components/site/FloatingWhatsApp";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildAbsoluteUrl } from "@/lib/seo-inventory";
import { buildBreadcrumbSchema, buildWebPageSchema } from "@/lib/schema-engine";
import { buildDynamicWhatsAppUrl, useBrandSettings } from "@/lib/seo-store";
import { useSiteSettings } from "@/lib/site-settings";

const BUNDLES = [
  {
    name: "Get More Customers Pack",
    summary: "Attract high-intent leads and keep buyers coming back with unified marketing & email retention.",
    items: [
      "SEO & Speed Optimization",
      "Performance Paid Advertising",
      "Social Media & Creative Direction",
      "Email Marketing & Retention Systems",
    ],
  },
  {
    name: "Website & Store Launch Pack",
    summary: "Launch a fast, conversion-ready website or online store tailored for mobile shoppers.",
    items: [
      "Web Development / Shopify / WordPress",
      "E-Commerce Checkout & COD Setup",
      "UI/UX & Product Design",
      "Analytics, Meta Pixel & GA4 Tracking",
    ],
  },
  {
    name: "Business Operations & Automation Pack",
    summary: "Replace spreadsheets and manual tasks with custom software, CRM/ERP, and AI workflows.",
    items: [
      "Custom Software & Internal Portals",
      "Dedicated CRM & ERP Systems",
      "Mobile App Development (iOS & Android)",
      "AI & Business Automation",
    ],
  },
];

export const Route = createFileRoute("/packages")({
  head: () => {
    const title = "Custom Service Bundles on WhatsApp | AYMO DIGITAL";
    const description =
      "Combine marketing, websites, Shopify/WordPress stores, CRM/ERP, and automation into one cohesive plan. Request custom bundle pricing directly on WhatsApp.";
    const canonical = buildAbsoluteUrl("/packages");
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
  component: BundlesWhatsAppPage,
});

function BundlesWhatsAppPage() {
  const { brand } = useBrandSettings();
  const { settings } = useSiteSettings();
  const waNumber = brand.whatsapp_number?.trim() || settings.whatsapp_number?.trim() || "";

  const schemas = [
    buildWebPageSchema({
      path: "/packages",
      title: "Custom Service Bundles on WhatsApp | AYMO DIGITAL",
      description:
        "Combine AYMO DIGITAL services into one custom bundle quote directly on WhatsApp.",
      type: "WebPage",
    }),
    buildBreadcrumbSchema([
      { name: "Home", path: "/" },
      { name: "Bundles", path: "/packages" },
    ]),
  ];

  return (
    <main className="overflow-x-clip bg-transparent text-foreground">
      <JsonLd data={schemas} />
      <SiteHeader />

      <PageHero
        eyebrow="Custom Growth Bundles"
        title="Combine Services &"
        highlight="Ask on WhatsApp."
        text="Pick the combination that matches your business goals. Click WhatsApp below with the bundle details pre-filled to receive a tailored proposal."
      />

      <section className="page-shell py-14">
        <div className="grid gap-6 md:grid-cols-3">
          {BUNDLES.map((bundle, idx) => {
            const msg = [
              `Hi AYMO Digital! I'm interested in the *${bundle.name}*.`,
              "",
              bundle.summary,
              "",
              "Services in this bundle:",
              ...bundle.items.map((item) => `• ${item}`),
              "",
              "Please share custom pricing & timeline.",
            ].join("\n");
            const waUrl = buildDynamicWhatsAppUrl(waNumber, msg);

            return (
              <Reveal key={bundle.name} delay={idx * 80}>
                <article className="flex h-full flex-col rounded-2xl border border-border bg-card p-6 shadow-soft">
                  <h2 className="font-display text-xl font-extrabold text-foreground">
                    {bundle.name}
                  </h2>
                  <p className="mt-2 text-xs leading-5 text-muted-foreground">
                    {bundle.summary}
                  </p>
                  <div className="mt-5 flex-1 space-y-2.5 border-t border-border/60 pt-4">
                    {bundle.items.map((item) => (
                      <div key={item} className="flex items-start gap-2 text-sm text-foreground">
                        <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />
                        <span>{item}</span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-6 flex flex-col gap-2">
                    {waUrl && (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-full bg-[#25D366] px-4 text-xs font-extrabold text-white shadow-sm transition-colors hover:bg-[#1fb858]"
                      >
                        <WhatsAppIcon className="size-4" />
                        <span>Get Bundle Price on WhatsApp</span>
                      </a>
                    )}
                    <Button asChild variant="outline" size="sm" className="w-full">
                      <Link to="/services">
                        Explore Individual Services <ArrowRight className="size-3.5" />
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
