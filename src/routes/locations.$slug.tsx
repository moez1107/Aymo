import { createFileRoute, Link } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { ArrowLeft, CheckCircle2, Clock, ExternalLink, Mail, MapPin, Phone } from "lucide-react";
import { PageHero, SiteFooter, SiteHeader } from "@/components/site";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildAbsoluteUrl, SITE_ORIGIN } from "@/lib/seo-inventory";
import {
  buildBreadcrumbSchema,
  buildLocalBusinessSchema,
  buildWebPageSchema,
} from "@/lib/schema-engine";
import { buildMailHref, buildTelHref, type BusinessLocationRecord } from "@/lib/seo-store";
import { Button } from "@/components/ui/button";

type SerializableLocation = Omit<BusinessLocationRecord, "schema_json">;

const fetchVerifiedLocationBySlug = createServerFn({ method: "GET" })
  .inputValidator((slug: string) => String(slug || "").trim().slice(0, 140))
  .handler(async ({ data: slug }): Promise<SerializableLocation | null> => {
    if (!slug) return null;
    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/legacy-client.server");
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data, error } = await (supabaseAdmin.from as any)("business_locations")
        .select("*")
        .eq("slug", slug)
        .eq("verification_status", "verified")
        .eq("is_active", true)
        .maybeSingle();
      if (error || !data || !data.verified_address?.trim()) return null;
      const { schema_json: _schemaJson, ...serializable } = data as BusinessLocationRecord;
      return serializable;
    } catch {
      return null;
    }
  });

export const Route = createFileRoute("/locations/$slug")({
  loader: async ({ params }) => {
    const loc = await fetchVerifiedLocationBySlug({ data: params.slug });
    return { loc };
  },
  head: ({ loaderData, params }) => {
    const loc = loaderData?.loc ?? null;
    if (!loc) {
      return {
        meta: [
          { title: "Location Not Published | AYMO" },
          {
            name: "description",
            content:
              "This location is not currently published as a verified operational branch.",
          },
          { name: "robots", content: "noindex, follow" },
        ],
        links: [{ rel: "canonical", href: buildAbsoluteUrl(`/locations/${params.slug}`) }],
      };
    }

    const title = loc.seo_title?.trim() || `${loc.name}, ${loc.city} | AYMO`;
    const description =
      loc.meta_description?.trim() ||
      loc.description?.trim() ||
      `Verified operational AYMO location in ${loc.city}, ${loc.country}.`;
    const canonical = loc.canonical_url?.trim() || buildAbsoluteUrl(`/locations/${loc.slug}`);
    const ogImage = loc.images?.[0] || `${SITE_ORIGIN}/aymo-logo.png`;

    return {
      meta: [
        { title },
        { name: "description", content: description },
        { name: "robots", content: "index, follow" },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:image", content: ogImage },
        { property: "og:url", content: canonical },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
      links: [{ rel: "canonical", href: canonical }],
    };
  },
  component: VerifiedLocationPage,
});

function VerifiedLocationPage() {
  const { loc } = Route.useLoaderData();

  if (!loc) {
    return (
      <main className="overflow-x-clip bg-transparent text-foreground">
        <SiteHeader />
        <div className="page-shell max-w-2xl py-24 text-center space-y-4">
          <h1 className="font-display text-3xl font-extrabold text-espresso">
            Location Not Published
          </h1>
          <p className="text-sm leading-6 text-muted-foreground">
            This location is not currently verified as an official public branch. To avoid misleading
            local listings, only verified operational offices are published.
          </p>
          <div className="pt-4 flex justify-center gap-3">
            <Button asChild variant="outline">
              <Link to="/locations">
                <ArrowLeft className="size-4" /> All Locations
              </Link>
            </Button>
            <Button asChild variant="hero">
              <Link to="/contact">Contact Us</Link>
            </Button>
          </div>
        </div>
        <SiteFooter />
      </main>
    );
  }

  const localBusinessSchema = buildLocalBusinessSchema({
    slug: loc.slug,
    name: loc.name,
    verifiedAddress: loc.verified_address,
    city: loc.city,
    province: loc.province,
    country: loc.country,
    postalCode: loc.postal_code,
    latitude: loc.latitude,
    longitude: loc.longitude,
    phone: loc.phone,
    email: loc.email,
    googleMapsUrl: loc.google_maps_url,
    googleBusinessProfileUrl: loc.google_business_profile_url,
    businessHours: loc.business_hours,
    description: loc.description,
    images: loc.images,
    availableServices: loc.available_services,
  });

  const schemas = [
    buildWebPageSchema({
      path: `/locations/${loc.slug}`,
      title: loc.seo_title || `${loc.name} | AYMO`,
      description: loc.meta_description || loc.description,
    }),
    buildBreadcrumbSchema([
      { name: "Home", path: "/" },
      { name: "Locations", path: "/locations" },
      { name: loc.name, path: `/locations/${loc.slug}` },
    ]),
    localBusinessSchema,
  ];

  return (
    <main className="overflow-x-clip bg-transparent text-foreground">
      <JsonLd data={schemas} />
      <SiteHeader />

      <PageHero
        eyebrow="Verified Branch"
        title={loc.name}
        highlight={loc.city}
        text={loc.description || `Official verified AYMO operational location in ${loc.city}, ${loc.country}.`}
      />

      <section className="page-shell py-16 space-y-8">
        {loc.images && loc.images.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {loc.images.map((img, i) => (
              <div key={img} className="aspect-[16/10] overflow-hidden rounded-2xl border border-border bg-muted">
                <img
                  src={img}
                  alt={`${loc.name} — photo ${i + 1}`}
                  width={800}
                  height={500}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </div>
            ))}
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="ios-glass-card rounded-2xl p-7 space-y-5">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700">
              <CheckCircle2 className="size-4" /> Verified Operational Address
            </div>
            <p className="flex items-start gap-2.5 text-sm text-foreground">
              <MapPin className="mt-0.5 size-4 shrink-0 text-primary" />
              <span>
                {loc.verified_address}, {loc.city}
                {loc.province ? `, ${loc.province}` : ""}
                {loc.postal_code ? ` ${loc.postal_code}` : ""}, {loc.country}
              </span>
            </p>
            {loc.business_hours && (
              <p className="flex items-center gap-2.5 text-sm text-muted-foreground">
                <Clock className="size-4 shrink-0 text-primary" /> {loc.business_hours}
              </p>
            )}
            {loc.phone && (
              <p className="flex items-center gap-2.5 text-sm">
                <Phone className="size-4 shrink-0 text-primary" />
                <a href={buildTelHref(loc.phone)} className="font-semibold text-espresso hover:text-primary">
                  {loc.phone}
                </a>
              </p>
            )}
            {loc.email && (
              <p className="flex items-center gap-2.5 text-sm">
                <Mail className="size-4 shrink-0 text-primary" />
                <a href={buildMailHref(loc.email)} className="font-semibold text-espresso hover:text-primary">
                  {loc.email}
                </a>
              </p>
            )}
            <div className="flex flex-wrap gap-3 pt-2">
              {loc.google_maps_url && (
                <Button asChild variant="outline" size="sm">
                  <a href={loc.google_maps_url} target="_blank" rel="noopener noreferrer">
                    Open in Google Maps <ExternalLink className="size-3.5" />
                  </a>
                </Button>
              )}
              {loc.google_business_profile_url && (
                <Button asChild variant="outline" size="sm">
                  <a href={loc.google_business_profile_url} target="_blank" rel="noopener noreferrer">
                    Google Business Profile <ExternalLink className="size-3.5" />
                  </a>
                </Button>
              )}
            </div>
          </div>

          <div className="ios-glass-card rounded-2xl p-7">
            <h2 className="font-display text-lg font-extrabold text-espresso">Available Services</h2>
            {loc.available_services && loc.available_services.length > 0 ? (
              <ul className="mt-4 space-y-2 text-sm text-foreground/85">
                {loc.available_services.map((srv) => (
                  <li key={srv} className="flex items-center gap-2">
                    <CheckCircle2 className="size-4 text-primary" /> {srv}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">
                Full digital engineering, SEO, paid advertising, and business automation services.
              </p>
            )}
            <Button asChild variant="hero" className="mt-6 w-full">
              <Link to="/contact">Schedule a Consultation</Link>
            </Button>
          </div>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
