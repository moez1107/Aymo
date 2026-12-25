import { createFileRoute } from "@tanstack/react-router";
import { PremiumHome } from "@/components/premium-home";
import { JsonLd } from "@/components/seo/JsonLd";
import { fetchPublishedServices } from "@/lib/services-cms";
import { buildAbsoluteUrl, SITE_ORIGIN } from "@/lib/seo-inventory";
import { buildOrganizationSchema, buildWebSiteSchema } from "@/lib/schema-engine";

export const Route = createFileRoute("/")({
  loader: async () => fetchPublishedServices(),
  head: () => ({
    meta: [
      { title: "AYMO — Digital Engineering & Business Growth Company" },
      {
        name: "description",
        content:
          "AYMO helps businesses attract the right customers, improve sales, and automate operations through smart marketing, custom software, and SEO.",
      },
      { property: "og:title", content: "AYMO — Digital Engineering & Business Growth Company" },
      {
        property: "og:description",
        content:
          "Attract more customers, generate more enquiries, increase sales, and improve business operations with practical digital solutions.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: buildAbsoluteUrl("/") },
      { property: "og:image", content: buildAbsoluteUrl("/aymo-logo.png") },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: buildAbsoluteUrl("/") }],
  }),
  component: HomeRoute,
});

function HomeRoute() {
  const loaderData = Route.useLoaderData();
  const org = buildOrganizationSchema({
    brandName: "AYMO",
    tagline: "Digital Engineering & Business Growth Company",
    description:
      "Digital engineering, marketing, and business automation partner helping businesses grow with measurable systems.",
    logoUrl: "/aymo-logo.png",
    websiteUrl: SITE_ORIGIN,
    experience: "3 years",
  });
  const site = buildWebSiteSchema("AYMO", SITE_ORIGIN);

  return (
    <>
      <JsonLd data={[org, site]} />
      <PremiumHome
        initialServices={loaderData.services}
        initialServicesLive={loaderData.isLive}
      />
    </>
  );
}
