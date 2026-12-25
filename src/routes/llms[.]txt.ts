import { createFileRoute } from "@tanstack/react-router";
import { services } from "@/lib/services-data";
import { articles, getBlogCategories } from "@/lib/blog-data";
import { directors } from "@/lib/company-data";
import { SITE_ORIGIN } from "@/lib/seo-inventory";

async function fetchVerifiedLocationsForLlms() {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/legacy-client.server");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (supabaseAdmin.from as any)("business_locations")
      .select("slug,name,city,country,verified_address")
      .eq("verification_status", "verified")
      .eq("is_active", true);
    if (error || !Array.isArray(data)) return [];
    return (data as { slug: string; name: string; city: string; country: string; verified_address?: string }[]).filter(
      (loc) => Boolean(loc.verified_address?.trim()),
    );
  } catch {
    return [];
  }
}

export const Route = createFileRoute("/llms.txt")({
  server: {
    handlers: {
      GET: async () => {
        const categories = getBlogCategories(articles);
        const verifiedLocations = await fetchVerifiedLocationsForLlms();

        const lines = [
          "# AYMO",
          "",
          "> AYMO is a digital engineering, marketing, and business automation company with 3 years of experience helping businesses attract customers, improve conversions, and streamline operations.",
          "",
          "Note: This file is a factual directory of public resources. It does not guarantee rankings or citations in AI systems.",
          "",
          "## Core Pages",
          `- [Homepage](${SITE_ORIGIN}/)`,
          `- [About AYMO](${SITE_ORIGIN}/about)`,
          `- [Leadership & Directors](${SITE_ORIGIN}/directors)`,
          `- [Specialist Team](${SITE_ORIGIN}/team)`,
          `- [Services](${SITE_ORIGIN}/services)`,
          `- [Custom Quotes via WhatsApp](${SITE_ORIGIN}/pricing)`,
          `- [Custom Growth Bundles](${SITE_ORIGIN}/packages)`,
          `- [Industries](${SITE_ORIGIN}/industries)`,
          `- [Portfolio & Case Studies](${SITE_ORIGIN}/work)`,
          `- [Client Reviews](${SITE_ORIGIN}/reviews)`,
          `- [Locations & Service Areas](${SITE_ORIGIN}/locations)`,
          `- [Resources Hub](${SITE_ORIGIN}/resources)`,
          `- [Growth Guides & Playbooks](${SITE_ORIGIN}/guides)`,
          `- [Blog & Insights](${SITE_ORIGIN}/blog)`,
          `- [FAQs](${SITE_ORIGIN}/faq)`,
          `- [Contact](${SITE_ORIGIN}/contact)`,
          `- [HTML Sitemap](${SITE_ORIGIN}/sitemap)`,
          "",
          "## Leadership",
          ...directors.map((d) => `- [${d.name} — ${d.role}](${SITE_ORIGIN}/directors/${d.slug}): ${d.shortBio}`),
          "",
          "## Services",
          ...services.map((s) => `- [${s.title}](${SITE_ORIGIN}/services/${s.slug}): ${s.summary}`),
          "",
          "## Blog Topic Archives",
          ...categories.map((c) => `- [${c.name}](${SITE_ORIGIN}/blog/category/${c.slug}): ${c.description}`),
          "",
          "## Guides & Articles",
          ...articles.map((a) => `- [${a.title}](${SITE_ORIGIN}/blog/${a.slug}): ${a.summary}`),
          ...(verifiedLocations.length > 0
            ? [
                "",
                "## Verified Locations",
                ...verifiedLocations.map(
                  (loc) =>
                    `- [${loc.name}](${SITE_ORIGIN}/locations/${loc.slug}): ${loc.verified_address}, ${loc.city}, ${loc.country}`,
                ),
              ]
            : []),
          "",
          "## Policies",
          `- [Privacy Policy](${SITE_ORIGIN}/privacy)`,
          `- [Terms & Conditions](${SITE_ORIGIN}/terms)`,
          `- [Cookie Policy](${SITE_ORIGIN}/cookie-policy)`,
          "",
        ];

        return new Response(lines.join("\n"), {
          status: 200,
          headers: {
            "Content-Type": "text/plain; charset=utf-8",
            "Cache-Control": "public, max-age=3600",
          },
        });
      },
    },
  },
});
