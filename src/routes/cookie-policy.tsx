import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHero, SiteFooter, SiteHeader } from "@/components/site";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildAbsoluteUrl } from "@/lib/seo-inventory";
import { buildBreadcrumbSchema, buildWebPageSchema } from "@/lib/schema-engine";

export const Route = createFileRoute("/cookie-policy")({
  head: () => {
    const title = "Cookie Policy | AYMO";
    const description =
      "How AYMO uses essential, preference, and optional analytics cookies, and how you can manage them in your browser.";
    const canonical = buildAbsoluteUrl("/cookie-policy");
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
  component: CookiePolicyPage,
});

function CookiePolicyPage() {
  const schemas = [
    buildWebPageSchema({
      path: "/cookie-policy",
      title: "Cookie Policy | AYMO",
      description: "Details on cookies and local storage used on AYMO.",
    }),
    buildBreadcrumbSchema([
      { name: "Home", path: "/" },
      { name: "Cookie Policy", path: "/cookie-policy" },
    ]),
  ];

  return (
    <main className="overflow-x-clip bg-transparent text-foreground">
      <JsonLd data={schemas} />
      <SiteHeader />

      <PageHero
        eyebrow="Legal"
        title="Cookie"
        highlight="Policy"
        text="Clear information about the cookies and browser storage AYMO uses to keep the site fast, secure, and reliable."
      />

      <section className="page-shell max-w-3xl py-16 space-y-8 text-sm leading-7 text-muted-foreground">
        <div>
          <h2 className="font-display text-xl font-bold text-espresso">1. Essential Cookies &amp; Storage</h2>
          <p className="mt-2">
            Required for core site functionality including authentication sessions for authorized client,
            team, and admin portals, security protections, and saving UI display preferences.
          </p>
        </div>
        <div>
          <h2 className="font-display text-xl font-bold text-espresso">2. Analytics Cookies (When Enabled)</h2>
          <p className="mt-2">
            Optional analytics integrations help us understand which pages and guides are most useful so
            we can improve performance and content clarity. We do not sell personal browsing data.
          </p>
        </div>
        <div>
          <h2 className="font-display text-xl font-bold text-espresso">3. Managing Cookies</h2>
          <p className="mt-2">
            You can clear or restrict cookies at any time through your browser settings. Disabling
            essential cookies may prevent authenticated portal sign-in from working correctly.
          </p>
        </div>
        <div>
          <h2 className="font-display text-xl font-bold text-espresso">4. Related Policies</h2>
          <p className="mt-2">
            Review our <Link to="/privacy" className="font-semibold text-primary hover:underline">Privacy Policy</Link> and{" "}
            <Link to="/terms" className="font-semibold text-primary hover:underline">Terms &amp; Conditions</Link>, or{" "}
            <Link to="/contact" className="font-semibold text-primary hover:underline">contact us</Link> with any questions.
          </p>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
