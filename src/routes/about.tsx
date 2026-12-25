import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Check,
  Eye,
  HeartHandshake,
  Lightbulb,
  MessageCircle,
  MousePointerClick,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHero, Reveal, SiteFooter, SiteHeader } from "@/components/site";
import { JsonLd } from "@/components/seo/JsonLd";
import { directors, team } from "@/lib/company-data";
import { buildAbsoluteUrl } from "@/lib/seo-inventory";
import { buildBreadcrumbSchema, buildWebPageSchema } from "@/lib/schema-engine";
import { buildDynamicWhatsAppUrl, buildMailHref, buildTelHref, useBrandSettings } from "@/lib/seo-store";
import { useSiteSettings } from "@/lib/site-settings";

export const Route = createFileRoute("/about")({
  head: () => {
    const title = "About Us | AYMO — Digital Engineering & Business Growth";
    const description =
      "Learn why AYMO was founded: to give ambitious business owners direct access to experienced growth architects and software engineers without agency runaround.";
    const canonical = buildAbsoluteUrl("/about");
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
  component: AboutPage,
});

const values = [
  {
    icon: Lightbulb,
    title: "Clarity Before Activity",
    text: "Every channel, feature, and campaign begins with a clear commercial reason to exist. We never build or advertise without a defined path to revenue.",
  },
  {
    icon: ShieldCheck,
    title: "Uncompromising Accountability",
    text: "We report on raw commercial metrics — qualified inquiries, conversion rates, and revenue — not inflated vanity metrics that mask poor performance.",
  },
  {
    icon: Zap,
    title: "Engineering + Marketing Together",
    text: "Software engineers and performance media buyers collaborate directly. No waiting weeks for external contractors to fix a tracking pixel or optimize a database.",
  },
  {
    icon: MousePointerClick,
    title: "Creative That Converts",
    text: "World-class visual aesthetics are essential, but only when paired with conversion psychology and an effortless path for the customer to take action.",
  },
  {
    icon: HeartHandshake,
    title: "Partnership, Not Vendor-Ship",
    text: "We treat your budget as if it were our own money. If an idea won't generate a return, we will candidly tell you before you spend a single pound.",
  },
  {
    icon: Eye,
    title: "100% Asset Ownership",
    text: "Your code, ad accounts, design files, and customer data belong to you forever. We never lock you into proprietary platforms or hold access hostage.",
  },
];

const operatingPrinciples = [
  {
    title: "Why AYMO DIGITAL Was Established",
    body: "We started AYMO DIGITAL because we watched too many smart business owners burn substantial budgets on conventional agencies. Most marketing agencies can run ads but cannot write code or fix broken checkout software. Most software development agencies can build databases but don't understand consumer psychology or how to acquire paying customers. AYMO DIGITAL unites both under one roof.",
  },
  {
    title: "Who Actually Works on Your Project",
    body: "You never get passed down to a junior account manager who knows less about your business than you do. Moez Rehman directly architects the technical strategy and revenue funnels; Malaika Jahangir oversees the creative direction and user experience; and our seven senior specialists execute the build and marketing.",
  },
  {
    title: "How We Communicate",
    body: "No endless bureaucratic ticket queues. We work in structured weekly sprints with transparent updates via WhatsApp, video walk-throughs, and shared analytics dashboards. You always know what was completed, why it matters, and what comes next.",
  },
];

function AboutPage() {
  const { brand } = useBrandSettings();
  const { settings } = useSiteSettings();
  const primaryPhone = brand.business_phone || settings.phone_primary;
  const secondaryPhone = String(brand.organization_schema?.["secondary_phone"] ?? "") || settings.phone_secondary;
  const businessEmail = brand.business_email || settings.email;
  const waUrl = buildDynamicWhatsAppUrl(
    brand.whatsapp_number || settings.whatsapp_number,
    "Hi Moez, I would like to discuss my business growth.",
  );

  const schemas = [
    buildWebPageSchema({
      path: "/about",
      title: "About Us | AYMO — Digital Engineering & Business Growth",
      description:
        "Learn why AYMO was founded: direct access to growth architects and software engineers with founder accountability.",
      type: "AboutPage",
    }),
    buildBreadcrumbSchema([
      { name: "Home", path: "/" },
      { name: "About", path: "/about" },
    ]),
  ];

  return (
    <main className="overflow-x-clip bg-transparent text-foreground">
      <JsonLd data={schemas} />
      <SiteHeader />

      <PageHero
        eyebrow="Who We Are"
        title="We Help Businesses"
        highlight="Grow."
        text="AYMO DIGITAL is a digital engineering and business growth company. We partner with ambitious business owners across the UK, Pakistan, the Gulf, and internationally to attract customers, increase sales, and build scalable digital systems."
      />

      {/* ── Core Philosophy & Story ── */}
      <section className="page-shell py-20">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.1fr] lg:items-center">
          <Reveal>
            <p className="eyebrow">The Founding Mission</p>
            <h2 className="section-title">
              Built for commercial outcomes, <span>not billable agency hours.</span>
            </h2>
            <p className="mt-5 text-sm leading-7 text-muted-foreground">
              Most businesses don't need another generic website template or an agency that simply posts pictures on social media. They need a predictable system to generate inquiries, a frictionless platform to turn visitors into buyers, and streamlined operations that save management hours.
            </p>
            <p className="mt-4 text-sm leading-7 text-muted-foreground">
              Whether we are building a bespoke ERP system, designing a high-speed e-commerce platform, or managing performance advertising campaigns, every decision is guided by one question: <em>Does this move our client's business forward?</em>
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Button asChild variant="hero">
                <Link to="/contact">
                  Talk About Your Business <ArrowRight className="size-4" />
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link to="/directors">
                  Meet the Directors
                </Link>
              </Button>
            </div>
          </Reveal>

          <Reveal delay={120} className="space-y-6">
            {operatingPrinciples.map((principle) => (
              <div key={principle.title} className="rounded-xl border border-border bg-card p-6 shadow-soft sm:p-8">
                <h3 className="font-display text-lg font-extrabold text-foreground">{principle.title}</h3>
                <p className="mt-3 text-sm leading-7 text-muted-foreground">{principle.body}</p>
              </div>
            ))}
          </Reveal>
        </div>
      </section>

      {/* ── Directors Spotlight ── */}
      <section className="border-y border-border bg-muted/40 py-20">
        <div className="page-shell">
          <Reveal className="mx-auto max-w-2xl text-center">
            <p className="eyebrow">Company Leadership</p>
            <h2 className="section-title">
              Direct accountability from our <span>leadership.</span>
            </h2>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              You work directly with experienced leaders who have personal responsibility for your success.
            </p>
          </Reveal>

          <div className="mx-auto mt-12 grid max-w-5xl gap-8 md:grid-cols-2">
            {directors.map((dir, idx) => (
              <Reveal key={dir.slug} delay={idx * 100}>
                <Link
                  to="/directors/$slug"
                  params={{ slug: dir.slug }}
                  className="group block h-full rounded-3xl"
                >
                  <article className="ios-glass-card flex h-full flex-col items-center rounded-3xl p-6 text-center hover:-translate-y-1 hover:bg-white/75 sm:p-7">
                    <div className="relative size-28 shrink-0 overflow-hidden rounded-2xl bg-gradient-to-br from-violet-100/80 via-slate-100/70 to-sky-100/80 shadow-sm sm:size-32">
                      <img
                        src={dir.image}
                        alt={dir.name}
                        referrerPolicy="no-referrer"
                        width={256}
                        height={256}
                        className="h-full w-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-105"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).style.display = "none";
                        }}
                      />
                      <div className="absolute inset-0 -z-10 flex items-center justify-center font-display text-3xl font-bold text-primary/70">
                        {dir.initials}
                      </div>
                    </div>
                    <div className="mt-5 flex flex-1 flex-col items-center">
                      <h3 className="font-display text-xl font-bold text-foreground transition-colors group-hover:text-primary sm:text-2xl">
                        {dir.name}
                      </h3>
                      <p className="mt-1 text-sm font-semibold text-primary">{dir.role}</p>
                      <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                        {dir.shortBio}
                      </p>
                    </div>
                  </article>
                </Link>
              </Reveal>
            ))}
          </div>

          <div className="mt-10 text-center">
            <Link to="/team" className="inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline">
              View our full team of 7 specialist engineers &amp; marketers <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* ── What We Stand For ── */}
      <section className="page-shell py-20">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="eyebrow">Our Values</p>
          <h2 className="section-title">
            The principles behind <span>every engagement.</span>
          </h2>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            Clear standards that protect your investment and ensure dependable execution.
          </p>
        </Reveal>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {values.map(({ icon: Icon, title, text }, index) => (
            <Reveal key={title} delay={(index % 3) * 80}>
              <article className="flex h-full flex-col rounded-xl border border-border bg-card p-7 shadow-soft">
                <span className="value-icon flex size-12 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Icon className="size-6" />
                </span>
                <h3 className="mt-5 font-display text-lg font-extrabold">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{text}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ── International Operating Presence ── */}
      <section className="border-t border-border bg-card py-16">
        <div className="page-shell">
          <div className="grid gap-8 md:grid-cols-3">
            <div className="rounded-xl border border-border bg-background p-6">
              <span className="text-xs font-bold uppercase tracking-wider text-primary">UK Desk</span>
              <h3 className="mt-2 font-display text-lg font-extrabold">London (GMT)</h3>
              <p className="mt-2 text-xs leading-5 text-muted-foreground">
                UK client communications, contract structures, GBP banking, and European timezone alignment.
              </p>
              {secondaryPhone && (
                <a href={buildTelHref(secondaryPhone)} className="mt-4 block text-xs font-bold text-primary hover:underline">
                  {secondaryPhone}
                </a>
              )}
            </div>

            <div className="rounded-xl border border-border bg-background p-6">
              <span className="text-xs font-bold uppercase tracking-wider text-primary">Engineering Desk</span>
              <h3 className="mt-2 font-display text-lg font-extrabold">Islamabad / Karachi (PKT)</h3>
              <p className="mt-2 text-xs leading-5 text-muted-foreground">
                Full-stack software engineering, mobile development, performance marketing, and creative production studio.
              </p>
              {primaryPhone && (
                <a href={buildTelHref(primaryPhone)} className="mt-4 block text-xs font-bold text-primary hover:underline">
                  {primaryPhone}
                </a>
              )}
            </div>

            <div className="rounded-xl border border-border bg-background p-6">
              <span className="text-xs font-bold uppercase tracking-wider text-primary">Global Invoicing</span>
              <h3 className="mt-2 font-display text-lg font-extrabold">USD · GBP · AED</h3>
              <p className="mt-2 text-xs leading-5 text-muted-foreground">
                Transparent international agreements, milestone-based payments, and clean intellectual property transfer.
              </p>
              {businessEmail && (
                <a href={buildMailHref(businessEmail)} className="mt-4 block text-xs font-bold text-primary hover:underline">
                  {businessEmail}
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ── Final Callout ── */}
      <section className="bg-results text-results-foreground">
        <Reveal className="page-shell flex flex-col items-center gap-6 py-20 text-center">
          <h2 className="max-w-xl font-display text-3xl font-extrabold leading-tight sm:text-4xl">
            Ready to partner with a team that <span className="text-highlight">treats your business like its own?</span>
          </h2>
          <p className="max-w-md text-sm leading-6 text-results-muted">
            Tell us about your business goals. We'll provide honest, practical recommendations on how to move forward.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button asChild variant="results" size="lg">
              <Link to="/contact">
                Talk About Your Business <ArrowRight className="size-4" />
              </Link>
            </Button>
            {waUrl && (
              <Button asChild variant="outline" size="lg">
                <a
                  href={waUrl}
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
