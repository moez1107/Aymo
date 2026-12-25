import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import {
  buildLocalBusinessSchema,
  buildOrganizationSchema,
  buildWebPageSchema,
  buildWebSiteSchema,
  validateSchemaGraph,
} from "@/lib/schema-engine";
import { useBrandSettings, useBusinessLocations } from "@/lib/seo-store";

export const Route = createFileRoute("/_authenticated/admin/seo/schema")({
  component: AdminSeoSchemaPage,
});

function AdminSeoSchemaPage() {
  const { brand } = useBrandSettings();
  const { locations } = useBusinessLocations();

  const { entities, validation } = useMemo(() => {
    const socialUrls = Object.values(brand.social_profiles || {}).filter(Boolean);
    const org = buildOrganizationSchema({
      brandName: brand.brand_name,
      tagline: brand.brand_tagline,
      description: brand.brand_description,
      logoUrl: brand.brand_logo,
      websiteUrl: brand.website_url,
      email: brand.business_email,
      phone: brand.business_phone,
      socialProfiles: socialUrls,
      experience: brand.business_experience,
    });
    const site = buildWebSiteSchema(brand.brand_name, brand.website_url);
    const home = buildWebPageSchema({
      path: "/",
      title: brand.default_seo_title,
      description: brand.default_seo_description,
      websiteUrl: brand.website_url,
    });

    const verifiedLocalEntities = locations
      .filter((l) => l.verification_status === "verified" && l.is_active && l.verified_address.trim())
      .map((l) =>
        buildLocalBusinessSchema(
          {
            slug: l.slug,
            name: l.name,
            verifiedAddress: l.verified_address,
            city: l.city,
            province: l.province,
            country: l.country,
            postalCode: l.postal_code,
            latitude: l.latitude,
            longitude: l.longitude,
            phone: l.phone,
            email: l.email,
            googleMapsUrl: l.google_maps_url,
            businessHours: l.business_hours,
          },
          brand.website_url,
        ),
      )
      .filter(Boolean) as Record<string, unknown>[];

    const list = [org, site, home, ...verifiedLocalEntities];
    return { entities: list, validation: validateSchemaGraph(list) };
  }, [brand, locations]);

  return (
    <div className="space-y-6 pb-10">
      <div className="border-b border-espresso/10 pb-4">
        <h1 className="font-display text-2xl font-bold tracking-tight text-espresso">
          Structured Data / Schema Engine
        </h1>
        <p className="mt-1 text-xs text-foreground/65">
          Live JSON-LD generated from Brand Settings and Verified Locations using stable <code className="font-mono">@id</code> references. Unverified locations, fake reviews, and empty contact fields are automatically excluded.
        </p>
      </div>

      <div className="rounded-2xl border border-espresso/10 bg-white/75 p-4 flex items-center gap-3">
        {validation.valid ? (
          <>
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            <div className="text-xs text-emerald-900">
              <strong>Schema graph valid.</strong> {entities.length} entity block(s) validated with zero duplicate <code className="font-mono">@id</code> references.
            </div>
          </>
        ) : (
          <>
            <XCircle className="h-5 w-5 text-red-600" />
            <div className="text-xs text-red-800">
              <strong>Validation issues:</strong> {validation.errors.join(" ")}
            </div>
          </>
        )}
      </div>

      <div className="space-y-4">
        {entities.map((entity, idx) => (
          <div key={String(entity["@id"] || idx)} className="rounded-2xl border border-espresso/10 bg-white/70 p-4 backdrop-blur-md">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-bold text-espresso">@type: {String(entity["@type"])}</span>
              <span className="font-mono text-[10px] text-foreground/55">{String(entity["@id"] || "")}</span>
            </div>
            <pre className="overflow-x-auto rounded-xl bg-espresso p-3.5 text-[11px] leading-relaxed text-slate-100">
              {JSON.stringify(entity, null, 2)}
            </pre>
          </div>
        ))}
      </div>
    </div>
  );
}
