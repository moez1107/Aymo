import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, CheckCircle2, Globe2, MapPin, ShieldCheck } from "lucide-react";
import { PageHero, Reveal, SiteFooter, SiteHeader } from "@/components/site";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildAbsoluteUrl, SITE_ORIGIN } from "@/lib/seo-inventory";
import { buildBreadcrumbSchema, buildWebPageSchema } from "@/lib/schema-engine";
import { useBusinessLocations } from "@/lib/seo-store";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/locations/")({
  head: () => ({
    meta: [
      { title: "Locations & Service Areas | AYMO" },
      {
        name: "description",
        content:
          "View AYMO's verified operational locations and regional service coverage across Pakistan, the UK, and international markets.",
      },
      { property: "og:title", content: "Locations & Service Areas | AYMO" },
      {
        property: "og:description",
        content:
          "Verified operational locations and service regions where AYMO supports digital engineering and growth projects.",
      },
      { property: "og:image", content: `${SITE_ORIGIN}/aymo-logo.png` },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: buildAbsoluteUrl("/locations") }],
  }),
  component: LocationsIndexPage,
});

function LocationsIndexPage() {
  const { locations: allLocations, loading } = useBusinessLocations();
  const verifiedLocations = allLocations.filter(
    (l) => l.verification_status === "verified" && l.is_active && Boolean(l.verified_address?.trim()),
  );
  const serviceAreas = allLocations.filter(
    (l) => l.verification_status === "service_area_only",
  );

  const schema = [
    buildWebPageSchema({
      path: "/locations",
      title: "Locations & Service Areas | AYMO",
      description:
        "Verified operational locations and service areas where AYMO supports businesses.",
      type: "CollectionPage",
    }),
    buildBreadcrumbSchema([
      { name: "Home", path: "/" },
      { name: "Locations", path: "/locations" },
    ]),
  ];

  return (
    <main className="overflow-x-clip bg-transparent text-foreground">
      <JsonLd data={schema} />
      <SiteHeader />

      <PageHero
        eyebrow="Regional Presence"
        title="Locations &"
        highlight="Service Areas"
        text="We only publish official branch listings after complete address and operational verification. Explore where we actively deliver engineering and growth services."
      />

      <section className="page-shell py-16 space-y-12">
        {loading ? (
          <div className="rounded-2xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
            Loading verified locations…
          </div>
        ) : verifiedLocations.length > 0 ? (
          <div>
            <h2 className="font-display text-2xl font-extrabold text-espresso">
              Verified Operational Locations
            </h2>
            <div className="mt-6 grid gap-6 md:grid-cols-2">
              {verifiedLocations.map((loc) => (
                <Reveal key={loc.slug}>
                  <article className="ios-glass-card flex h-full flex-col overflow-hidden rounded-2xl">
                    {loc.images?.[0] && (
                      <div className="aspect-[16/9] w-full overflow-hidden bg-muted">
                        <img
                          src={loc.images[0]}
                          alt={`${loc.name} office`}
                          width={800}
                          height={450}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      </div>
                    )}
                    <div className="flex flex-1 flex-col justify-between p-6">
                      <div>
                        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700">
                          <CheckCircle2 className="size-4" /> Verified Location
                        </div>
                        <h3 className="mt-2 font-display text-xl font-extrabold text-espresso">
                          {loc.name}
                        </h3>
                        <p className="mt-2 text-sm text-muted-foreground">
                          {loc.verified_address}
                          {loc.city ? `, ${loc.city}` : ""}
                          {loc.province ? `, ${loc.province}` : ""}, {loc.country}
                        </p>
                        {loc.description && (
                          <p className="mt-3 text-sm leading-6 text-foreground/80">{loc.description}</p>
                        )}
                      </div>
                      <div className="mt-6 flex flex-wrap gap-3">
                        <Button asChild size="sm" variant="hero">
                          <Link to="/locations/$slug" params={{ slug: loc.slug }}>
                            View Location Details <ArrowRight className="size-3.5" />
                          </Link>
                        </Button>
                        {loc.google_maps_url && (
                          <Button asChild size="sm" variant="outline">
                            <a href={loc.google_maps_url} target="_blank" rel="noopener noreferrer">
                              Google Maps
                            </a>
                          </Button>
                        )}
                      </div>
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>
          </div>
        ) : (
          <div className="ios-glass-card rounded-2xl p-8 md:p-10">
            <div className="flex items-start gap-4">
              <div className="grid size-12 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                <ShieldCheck className="size-6" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-xl font-extrabold text-espresso">
                  Verification Policy
                </h2>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
                  To keep our local listings accurate and trustworthy, AYMO only publishes physical branch
                  pages once street addresses, hours, and operational details are verified. We currently
                  serve clients across Pakistan, the United Kingdom, the Gulf, and remote global markets.
                </p>
                <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <div className="rounded-xl border border-border bg-white/60 p-4">
                    <MapPin className="size-4 text-primary" />
                    <strong className="mt-2 block text-sm text-espresso">Islamabad &amp; Rawalpindi</strong>
                    <span className="text-xs text-muted-foreground">Digital &amp; engineering service region</span>
                  </div>
                  <div className="rounded-xl border border-border bg-white/60 p-4">
                    <MapPin className="size-4 text-primary" />
                    <strong className="mt-2 block text-sm text-espresso">Rawat, Punjab</strong>
                    <span className="text-xs text-muted-foreground">Regional technology service area</span>
                  </div>
                  <div className="rounded-xl border border-border bg-white/60 p-4">
                    <Globe2 className="size-4 text-primary" />
                    <strong className="mt-2 block text-sm text-espresso">UK &amp; International</strong>
                    <span className="text-xs text-muted-foreground">Remote delivery across timezones</span>
                  </div>
                </div>
                <div className="mt-6">
                  <Button asChild variant="hero">
                    <Link to="/contact">
                      Start a Conversation <ArrowRight className="size-4" />
                    </Link>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        {serviceAreas.length > 0 && (
          <div>
            <h2 className="font-display text-xl font-extrabold text-espresso">
              Regional Service Areas (Remote / On-Site Coverage)
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              These regions are covered by our delivery team and are not listed as separate walk-in branches.
            </p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {serviceAreas.map((area) => (
                <div key={area.id} className="rounded-xl border border-border bg-white/65 p-5">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-700">
                    <Globe2 className="size-3.5" /> Service Area
                  </div>
                  <h3 className="mt-2 font-display text-base font-bold text-espresso">{area.name}</h3>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {area.city}{area.province ? `, ${area.province}` : ""}, {area.country}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      <SiteFooter />
    </main>
  );
}
