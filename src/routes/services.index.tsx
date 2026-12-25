import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, CheckCircle2, Filter, MessageCircle, TrendingUp, Users, Cpu } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { PageHero, Reveal, SiteFooter, SiteHeader } from "@/components/site";
import { WhatsAppIcon } from "@/components/site/FloatingWhatsApp";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  services,
  type Service,
  type ServiceCategory,
} from "@/lib/services-data";
import {
  fetchPublishedServices,
  mapCmsServices,
  setClientServicesCache,
  type CmsServiceRow,
} from "@/lib/services-cms";
import { buildAbsoluteUrl } from "@/lib/seo-inventory";
import { buildBreadcrumbSchema, buildWebPageSchema } from "@/lib/schema-engine";
import { useCmsList } from "@/lib/use-cms";
import { buildDynamicWhatsAppUrl, useBrandSettings } from "@/lib/seo-store";
import { useSiteSettings } from "@/lib/site-settings";
import { trackMetaContact, trackMetaCustom } from "@/lib/meta-pixel/events";

export const Route = createFileRoute("/services/")({
  loader: async () => fetchPublishedServices(),
  head: () => {
    const title = "Business Growth & Digital Engineering Services | AYMO";
    const description =
      "Explore practical digital solutions designed to attract more customers, increase sales, and run your business better. Web development, software, AI automation, and performance marketing.";
    const canonical = buildAbsoluteUrl("/services");
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { property: "og:url", content: canonical },
        { property: "og:image", content: buildAbsoluteUrl(services[0]?.image || "/aymo-logo.png") },
        { name: "twitter:card", content: "summary_large_image" },
      ],
      links: [{ rel: "canonical", href: canonical }],
    };
  },
  component: ServicesPage,
});

const categoryDescriptions: Record<ServiceCategory, { title: string; subtitle: string; icon: typeof Users }> = {
  "get-customers": {
    title: "Get More Customers",
    subtitle: "SEO, paid ads, social media, content, email marketing & retention, and branding to attract and keep buyers.",
    icon: Users,
  },
  "increase-sales": {
    title: "Increase Your Sales",
    subtitle: "Web development, e-commerce, Shopify, WordPress, and conversion-focused UI/UX built to turn visits into orders.",
    icon: TrendingUp,
  },
  "run-better": {
    title: "Run Your Business Better",
    subtitle: "Mobile apps, custom software, dedicated CRM & ERP systems, and AI workflows that automate daily operations.",
    icon: Cpu,
  },
};

function ServiceCard({ service }: { service: Service }) {
  const { brand } = useBrandSettings();
  const { settings } = useSiteSettings();
  const includedPoints = (
    service.deliverables.length > 0 ? service.deliverables : service.customerBenefits
  ).slice(0, 4);

  const waNumber = brand.whatsapp_number?.trim() || settings.whatsapp_number?.trim() || "";
  const waDetailsMessage = [
    `Hi AYMO Digital! I'm interested in *${service.title}*.`,
    "",
    service.summary,
    "",
    "What I'd like to discuss:",
    ...includedPoints.map((pt) => `• ${pt}`),
    "",
    `Timeline: ${service.turnaround}`,
    "Please share pricing and next steps for my business.",
  ].join("\n");
  const waUrl = buildDynamicWhatsAppUrl(waNumber, waDetailsMessage);

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-soft transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg">
      <div className="relative aspect-[16/10] overflow-hidden bg-muted">
        <img
          src={service.image}
          alt={service.imageAlt}
          loading="lazy"
          width={800}
          height={500}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background/90 via-background/20 to-transparent" />
        <span className="absolute bottom-3 left-4 rounded-full bg-background/90 px-3 py-1 text-[11px] font-bold text-primary backdrop-blur-md">
          {service.categoryName}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-6 sm:p-7">
        <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
          {service.title}
        </span>
        <h3 className="mt-2 font-display text-xl font-extrabold leading-snug text-foreground group-hover:text-primary transition-colors">
          {service.headline}
        </h3>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          {service.summary}
        </p>

        {/* What's included points (3–4 concrete items so visitors know exactly what they get) */}
        <div className="mt-5 space-y-2 border-t border-border/60 pt-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-foreground/80">What&apos;s Included</p>
          {includedPoints.map((point) => (
            <div key={point} className="flex items-start gap-2 text-xs text-muted-foreground">
              <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-primary" />
              <span>{point}</span>
            </div>
          ))}
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-border/60 pt-4 text-xs">
          <span className="text-muted-foreground">
            Timeline: <strong className="text-foreground">{service.turnaround.split(" ")[0]}</strong>
          </span>
          <span className="font-bold text-[#16a34a]">Custom quote on WhatsApp</span>
        </div>

        <div className="mt-4 flex flex-col gap-2 pt-1">
          {waUrl && (
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-meta-tracked="true"
              onClick={() =>
                trackMetaContact({
                  method: "whatsapp",
                  source: "services_grid_card",
                  serviceName: service.title,
                  serviceSlug: service.slug,
                })
              }
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-full bg-[#25D366] px-4 text-xs font-extrabold text-white shadow-sm transition-colors hover:bg-[#1fb858]"
            >
              <WhatsAppIcon className="size-4" />
              <span>Get Pricing on WhatsApp</span>
            </a>
          )}
          <Button asChild variant="outline" className="w-full">
            <Link to="/services/$service" params={{ service: service.slug }}>
              View Full Details <ArrowRight className="size-4" />
            </Link>
          </Button>
        </div>
      </div>
    </article>
  );
}

function ServicesPage() {
  const loaderData = Route.useLoaderData();
  const [activeCategory, setActiveCategory] = useState<ServiceCategory | "all">("all");
  const { items: displayServices } = useCmsList<CmsServiceRow, Service>(
    "services",
    loaderData?.services ?? services,
    (rows) => {
      const mapped = mapCmsServices(rows);
      setClientServicesCache(mapped, true);
      return mapped;
    },
    undefined,
    Boolean(loaderData?.isLive),
  );
  const { brand } = useBrandSettings();
  const { settings } = useSiteSettings();
  const waNumber = brand.whatsapp_number || settings.whatsapp_number;
  const waConsultUrl = buildDynamicWhatsAppUrl(
    waNumber,
    "Hi Aymo Digital, I would like a free growth consultation.",
  );

  const filteredServices = activeCategory === "all"
    ? displayServices
    : displayServices.filter((s) => s.category === activeCategory);

  const schemas = [
    buildWebPageSchema({
      path: "/services",
      title: "Business Growth & Digital Engineering Services | AYMO",
      description:
        "Practical digital solutions across SEO, paid ads, web development, custom software, and AI automation.",
      type: "CollectionPage",
    }),
    buildBreadcrumbSchema([
      { name: "Home", path: "/" },
      { name: "Services", path: "/services" },
    ]),
  ];

  return (
    <main className="overflow-x-clip bg-transparent text-foreground">
      <JsonLd data={schemas} />
      <SiteHeader />

      <PageHero
        eyebrow="Practical Digital Solutions"
        title="We Help Your Business"
        highlight="Grow."
        text={`Technology and marketing are our delivery methods. Business improvement is the value we sell. Explore our ${displayServices.length} specialized capabilities organized around your core commercial objectives.`}
      />

      <div className="border-b border-border bg-background/80 py-3">
        <div className="page-shell flex flex-wrap items-center justify-center gap-4 text-xs font-bold">
          {waConsultUrl && (
            <a
              href={waConsultUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-[#16a34a] hover:underline"
            >
              <WhatsAppIcon className="size-3.5" /> Ask for Pricing on WhatsApp <ArrowRight className="size-3.5" />
            </a>
          )}
          <span className="text-border">|</span>
          <Link to="/contact" className="inline-flex items-center gap-1.5 text-foreground hover:text-primary">
            Request a Written Proposal <ArrowRight className="size-3.5" />
          </Link>
        </div>
      </div>

      {/* ── Category Highlights ── */}
      <section className="border-b border-border bg-card py-12">
        <div className="page-shell">
          <div className="grid gap-6 md:grid-cols-3">
            {(["get-customers", "increase-sales", "run-better"] as ServiceCategory[]).map((catKey) => {
              const cat = categoryDescriptions[catKey];
              const Icon = cat.icon;
              const isSelected = activeCategory === catKey;
              return (
                <button
                  key={catKey}
                  type="button"
                  onClick={() => {
                    const next = activeCategory === catKey ? "all" : catKey;
                    setActiveCategory(next);
                    trackMetaCustom("ServiceFilterClick", { category: next });
                  }}
                  className={`flex flex-col text-left rounded-xl border p-6 transition-all ${
                    isSelected
                      ? "border-primary bg-primary/5 ring-2 ring-primary/20 shadow-md"
                      : "border-border bg-background hover:border-primary/40 hover:-translate-y-0.5"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Icon className="size-5" />
                    </span>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
                      {displayServices.filter((s) => s.category === catKey).length} Solutions
                    </span>
                  </div>
                  <h2 className="mt-4 font-display text-lg font-extrabold">{cat.title}</h2>
                  <p className="mt-2 text-xs leading-5 text-muted-foreground">{cat.subtitle}</p>
                </button>
              );
            })}
          </div>

          {/* Filter Pills */}
          <div className="mt-8 flex flex-wrap items-center gap-2 border-t border-border/60 pt-6">
            <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground mr-2">
              <Filter className="size-3.5" /> Filter:
            </span>
            <Button
              type="button"
              size="sm"
              variant={activeCategory === "all" ? "default" : "outline"}
              onClick={() => setActiveCategory("all")}
            >
              All {displayServices.length} Solutions
            </Button>
            <Button
              type="button"
              size="sm"
              variant={activeCategory === "get-customers" ? "default" : "outline"}
              onClick={() => setActiveCategory("get-customers")}
            >
              Get More Customers ({displayServices.filter((s) => s.category === "get-customers").length})
            </Button>
            <Button
              type="button"
              size="sm"
              variant={activeCategory === "increase-sales" ? "default" : "outline"}
              onClick={() => setActiveCategory("increase-sales")}
            >
              Increase Your Sales ({displayServices.filter((s) => s.category === "increase-sales").length})
            </Button>
            <Button
              type="button"
              size="sm"
              variant={activeCategory === "run-better" ? "default" : "outline"}
              onClick={() => setActiveCategory("run-better")}
            >
              Run Your Business Better ({displayServices.filter((s) => s.category === "run-better").length})
            </Button>
          </div>
        </div>
      </section>

      {/* ── Services Grid ── */}
      <section className="page-shell py-16">
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          {filteredServices.map((service, index) => (
            <Reveal key={service.slug} delay={(index % 3) * 80}>
              <ServiceCard service={service} />
            </Reveal>
          ))}
        </div>
      </section>

      {/* ── Why Technology + Marketing Under One Roof ── */}
      <section className="border-y border-border bg-muted/40 py-20">
        <div className="page-shell">
          <Reveal className="mx-auto max-w-3xl text-center">
            <p className="eyebrow">The AYMO DIGITAL Advantage</p>
            <h2 className="section-title">
              Why having marketing and technology <span>under one roof matters.</span>
            </h2>
            <p className="mt-4 text-sm leading-7 text-muted-foreground">
              Most marketing agencies cannot fix your code or build internal software. Most software developers do not understand how to convert visitors or write compelling commercial copy. AYMO DIGITAL brings both together so you have one accountable partner.
            </p>
          </Reveal>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                title: "No Blame Shifting",
                desc: "When campaigns and landing pages are built by the same team, you never hear developers blame marketers or marketers blame developers. We take unified responsibility for results.",
              },
              {
                title: "Faster Time to Market",
                desc: "We don't wait weeks for an external technical contractor to install a tracking pixel or fix a checkout bug. Our software engineers and media buyers work side by side daily.",
              },
              {
                title: "Built for Business ROI",
                desc: "We don't build software as an academic exercise, nor do we run ads for vanity impressions. Every piece of code and every ad pound has one job: driving verified business growth.",
              },
            ].map((item, idx) => (
              <Reveal key={item.title} delay={idx * 100}>
                <div className="h-full rounded-xl border border-border bg-card p-6 shadow-soft">
                  <span className="font-display text-sm font-extrabold text-primary">0{idx + 1}</span>
                  <h3 className="mt-3 font-display text-lg font-extrabold">{item.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">{item.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── Free Consultation CTA Strip ── */}
      <section className="bg-results text-results-foreground">
        <Reveal className="page-shell flex flex-col items-center gap-6 py-20 text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-highlight">Next Step</p>
          <h2 className="max-w-2xl font-display text-3xl font-extrabold leading-tight sm:text-4xl">
            Not sure which solution fits your business right now?
          </h2>
          <p className="max-w-md text-sm leading-6 text-results-muted">
            Tell us about your current bottlenecks. We&apos;ll assess your goals and recommend the highest-leverage starting point for your budget.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button asChild variant="results" size="lg">
              <Link to="/contact">
                Talk About Your Business <ArrowRight className="size-4" />
              </Link>
            </Button>
            {waConsultUrl && (
              <Button asChild variant="outline" size="lg">
                <a
                  href={waConsultUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  WhatsApp Founder Direct <MessageCircle className="size-4" />
                </a>
              </Button>
            )}
          </div>
        </Reveal>
      </section>

      <SiteFooter />
    </main>
  );
}
