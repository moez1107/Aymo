import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { PageHero, SiteFooter, SiteHeader } from "@/components/site";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildAbsoluteUrl } from "@/lib/seo-inventory";
import {
  buildBreadcrumbSchema,
  buildFaqSchema,
  buildWebPageSchema,
} from "@/lib/schema-engine";
import { Button } from "@/components/ui/button";

const FAQS = [
  {
    category: "Services & Scope",
    question: "What services does AYMO provide?",
    answer:
      "AYMO delivers 13 core digital services across customer acquisition (SEO & speed optimization, performance marketing & paid ads, social media, content marketing, branding & graphic design), conversion (web development & custom panels, e-commerce development, UI/UX & product design, email marketing), and operations (mobile app development, custom software & internal portals, CRM & ERP systems, and AI business automation).",
  },
  {
    category: "Experience & Team",
    question: "How much experience does AYMO have?",
    answer:
      "AYMO brings 3 years of focused company experience uniting software engineering, performance marketing, and design under direct founder oversight so technical and growth decisions stay aligned.",
  },
  {
    category: "Ownership & Security",
    question: "Who owns the website code, ad accounts, and data?",
    answer:
      "Clients retain 100% ownership of their source code, design assets, ad accounts, analytics properties, and customer data upon project completion and agreed settlement.",
  },
  {
    category: "SEO & Results",
    question: "Do you guarantee #1 Google rankings or instant traffic?",
    answer:
      "No. No ethical agency can guarantee specific Google or AI search rankings because algorithms and competition change continuously. We commit to verified technical standards, transparent reporting, and measurable commercial metrics.",
  },
  {
    category: "Reporting",
    question: "How do you report progress and performance?",
    answer:
      "We report on real analytics and business outcomes—qualified enquiries, conversion rates, site health, Search Console trends when connected, and completed deliverables—rather than inflated vanity metrics.",
  },
  {
    category: "Process & Timelines",
    question: "How do we start a project with AYMO?",
    answer:
      "Start by sharing your goals via the contact page or consultation form. We audit your current website or funnel, outline a clear practical roadmap with scope and milestones, and kick off in focused weekly sprints.",
  },
];

export const Route = createFileRoute("/faq")({
  head: () => {
    const title = "Frequently Asked Questions | AYMO";
    const description =
      "Clear, direct answers on AYMO's services, 3 years of experience, asset ownership, SEO approach, reporting transparency, and project process.";
    const canonical = buildAbsoluteUrl("/faq");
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
  component: FaqPage,
});

function FaqPage() {
  const schemas = [
    buildWebPageSchema({
      path: "/faq",
      title: "Frequently Asked Questions | AYMO",
      description: "Direct answers about AYMO's services, process, ownership, and SEO standards.",
      type: "FAQPage",
    }),
    buildBreadcrumbSchema([
      { name: "Home", path: "/" },
      { name: "FAQ", path: "/faq" },
    ]),
    buildFaqSchema(FAQS),
  ];

  return (
    <main className="overflow-x-clip bg-transparent text-foreground">
      <JsonLd data={schemas} />
      <SiteHeader />

      <PageHero
        eyebrow="Direct Answers"
        title="Frequently Asked"
        highlight="Questions"
        text="Straightforward answers on how AYMO works, what you own, and how we measure growth honestly."
      />

      <section className="page-shell max-w-3xl py-16 space-y-4">
        {FAQS.map((item) => (
          <details key={item.question} className="faq-item">
            <summary>{item.question}</summary>
            <p>{item.answer}</p>
          </details>
        ))}

        <div className="pt-8 text-center">
          <p className="text-sm text-muted-foreground">Have a specific question about your project?</p>
          <Button asChild variant="hero" className="mt-4">
            <Link to="/contact">
              Ask Our Team <ArrowRight className="size-4" />
            </Link>
          </Button>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
