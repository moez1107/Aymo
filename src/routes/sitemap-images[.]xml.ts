import { createFileRoute } from "@tanstack/react-router";
import { buildAbsoluteUrl, getFullPublicUrlInventory } from "@/lib/seo-inventory";

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

async function fetchVerifiedLocationImages() {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/legacy-client.server");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (supabaseAdmin.from as any)("business_locations")
      .select("slug,name,description,city,verified_address,images")
      .eq("verification_status", "verified")
      .eq("is_active", true);
    if (error || !Array.isArray(data)) return [];
    return (
      data as {
        slug: string;
        name: string;
        description?: string;
        city?: string;
        verified_address?: string;
        images?: string[];
      }[]
    ).filter((loc) => Boolean(loc.verified_address?.trim()));
  } catch {
    return [];
  }
}

export const Route = createFileRoute("/sitemap-images.xml")({
  server: {
    handlers: {
      GET: async () => {
        const verifiedLocations = await fetchVerifiedLocationImages();
        const inventory = getFullPublicUrlInventory(verifiedLocations).map((item) => {
          const matchLoc = verifiedLocations.find((l) => `/locations/${l.slug}` === item.url);
          if (matchLoc && Array.isArray(matchLoc.images) && matchLoc.images.length > 0) {
            return {
              ...item,
              images: matchLoc.images
                .filter((u) => typeof u === "string" && u.trim())
                .map((u) => ({
                  loc: buildAbsoluteUrl(u.trim()),
                  title: `AYMO — ${matchLoc.name}`,
                  alt: `${matchLoc.name} office in ${matchLoc.city || ""}`.trim(),
                })),
            };
          }
          return item;
        }).filter(
          (item) => item.indexable && item.includeInSitemap && item.images && item.images.length > 0,
        );

        const body = [
          '<?xml version="1.0" encoding="UTF-8"?>',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
          ...inventory.map((item) => {
            const imgs = (item.images || [])
              .map(
                (img) =>
                  `    <image:image>\n` +
                  `      <image:loc>${escapeXml(img.loc)}</image:loc>\n` +
                  `      <image:title>${escapeXml(img.title)}</image:title>\n` +
                  `      <image:caption>${escapeXml(img.alt)}</image:caption>\n` +
                  `    </image:image>`,
              )
              .join("\n");
            return `  <url>\n    <loc>${escapeXml(item.canonical)}</loc>\n${imgs}\n  </url>`;
          }),
          "</urlset>",
        ].join("\n");

        return new Response(body, {
          status: 200,
          headers: {
            "Content-Type": "application/xml; charset=utf-8",
            "Cache-Control": "public, max-age=3600",
          },
        });
      },
    },
  },
});
