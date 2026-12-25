import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ServiceDetailPage } from "@/components/service-detail";
import { JsonLd } from "@/components/seo/JsonLd";
import { LEGACY_SERVICE_SLUG_ALIASES, type Service } from "@/lib/services-data";
import { fetchServiceBySlug } from "@/lib/services-cms";
import { buildAbsoluteUrl } from "@/lib/seo-inventory";
import {
  buildBreadcrumbSchema,
  buildFaqSchema,
  buildServiceSchema,
  buildWebPageSchema,
} from "@/lib/schema-engine";

export const Route = createFileRoute("/services/$service")({
  loader: async ({ params }) => {
    const alias = LEGACY_SERVICE_SLUG_ALIASES[params.service];
    if (alias) {
      throw redirect({ to: "/services/$service", params: { service: alias }, statusCode: 301 });
    }
    const result = await fetchServiceBySlug(params.service);
    if (!result) throw notFound();
    return result;
  },
  head: ({ loaderData, params }) => {
    const service = loaderData?.service;
    const title = service ? `${service.title} | AYMO` : "Service not found | AYMO";
    const description = service?.summary ?? "Explore AYMO digital engineering and growth services.";
    const canonical = buildAbsoluteUrl(
      service ? `/services/${service.slug}` : `/services/${params.service}`,
    );
    const ogImage = service?.image
      ? buildAbsoluteUrl(service.image)
      : buildAbsoluteUrl("/aymo-logo.png");
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { property: "og:url", content: canonical },
        { property: "og:image", content: ogImage },
        { name: "twitter:card", content: "summary_large_image" },
      ],
      links: [{ rel: "canonical", href: canonical }],
    };
  },
  component: ServiceRoute,
});

function ServiceRoute() {
  const loaderData = Route.useLoaderData();
  const [service, setService] = useState<Service>(loaderData.service);

  useEffect(() => {
    setService(loaderData.service);
    let active = true;
    // Revalidate in background so newly saved admin hero images appear without a full reload.
    fetchServiceBySlug(loaderData.service.slug, { bypassCache: true }).then((fresh) => {
      if (active && fresh?.isLive) {
        setService(fresh.service);
      }
    });
    return () => {
      active = false;
    };
  }, [loaderData.service]);

  const schemas = [
    buildWebPageSchema({
      path: `/services/${service.slug}`,
      title: `${service.title} | AYMO`,
      description: service.summary,
    }),
    buildServiceSchema({
      name: service.title,
      description: service.summary,
      path: `/services/${service.slug}`,
    }),
    buildBreadcrumbSchema([
      { name: "Home", path: "/" },
      { name: "Services", path: "/services" },
      { name: service.title, path: `/services/${service.slug}` },
    ]),
    ...(service.faqs.length > 0 ? [buildFaqSchema(service.faqs)] : []),
  ];

  return (
    <>
      <JsonLd data={schemas} />
      <ServiceDetailPage service={service} />
    </>
  );
}
