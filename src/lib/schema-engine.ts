import { buildAbsoluteUrl, SITE_ORIGIN } from "./seo-inventory";

export interface BrandEntityInput {
  brandName: string;
  tagline?: string;
  description?: string;
  logoUrl?: string;
  websiteUrl?: string;
  email?: string;
  phone?: string;
  secondaryPhone?: string;
  primaryAddress?: string;
  founderName?: string;
  founderTitle?: string;
  socialProfiles?: string[];
  experience?: string;
}

export interface VerifiedLocationInput {
  slug: string;
  name: string;
  verifiedAddress: string;
  city: string;
  province?: string;
  country: string;
  postalCode?: string;
  latitude?: number | null;
  longitude?: number | null;
  phone?: string;
  email?: string;
  googleMapsUrl?: string;
  googleBusinessProfileUrl?: string;
  businessHours?: string;
  description?: string;
  images?: string[];
  availableServices?: string[];
}

const orgId = (origin = SITE_ORIGIN) => `${origin.replace(/\/+$/, "")}/#organization`;
const websiteId = (origin = SITE_ORIGIN) => `${origin.replace(/\/+$/, "")}/#website`;

export function buildOrganizationSchema(brand: BrandEntityInput) {
  const origin = (brand.websiteUrl || SITE_ORIGIN).replace(/\/+$/, "");
  const sameAs = (brand.socialProfiles || []).map((u) => u.trim()).filter((u) => /^https?:\/\//i.test(u));

  const schema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": orgId(origin),
    name: brand.brandName || "AYMO",
    url: `${origin}/`,
    logo: buildAbsoluteUrl(brand.logoUrl || "/aymo-logo.png", origin),
  };

  if (brand.description?.trim()) schema["description"] = brand.description.trim();
  if (brand.tagline?.trim()) schema["slogan"] = brand.tagline.trim();
  if (brand.founderName?.trim()) {
    const founder: Record<string, unknown> = {
      "@type": "Person",
      name: brand.founderName.trim(),
    };
    if (brand.founderTitle?.trim()) founder["jobTitle"] = brand.founderTitle.trim();
    schema["founder"] = founder;
  }
  if (brand.primaryAddress?.trim()) {
    schema["address"] = {
      "@type": "PostalAddress",
      streetAddress: brand.primaryAddress.trim(),
    };
  }
  if (sameAs.length > 0) schema["sameAs"] = sameAs;

  const contactPoints: Record<string, unknown>[] = [];
  if (brand.email?.trim() || brand.phone?.trim()) {
    const cp: Record<string, unknown> = {
      "@type": "ContactPoint",
      contactType: "customer service",
    };
    if (brand.email?.trim()) cp["email"] = brand.email.trim();
    if (brand.phone?.trim()) cp["telephone"] = brand.phone.trim();
    contactPoints.push(cp);
  }
  if (brand.secondaryPhone?.trim()) {
    contactPoints.push({
      "@type": "ContactPoint",
      contactType: "sales",
      telephone: brand.secondaryPhone.trim(),
    });
  }
  if (contactPoints.length > 0) schema["contactPoint"] = contactPoints;
  return schema;
}

export function buildWebSiteSchema(brandName = "AYMO", websiteUrl = SITE_ORIGIN) {
  const origin = websiteUrl.replace(/\/+$/, "");
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": websiteId(origin),
    url: `${origin}/`,
    name: brandName,
    publisher: { "@id": orgId(origin) },
  };
}

export function buildWebPageSchema(opts: {
  path: string;
  title: string;
  description: string;
  type?: "WebPage" | "AboutPage" | "ContactPage" | "CollectionPage" | "FAQPage";
  websiteUrl?: string;
}) {
  const origin = (opts.websiteUrl || SITE_ORIGIN).replace(/\/+$/, "");
  const url = buildAbsoluteUrl(opts.path, origin);
  return {
    "@context": "https://schema.org",
    "@type": opts.type || "WebPage",
    "@id": `${url}#webpage`,
    url,
    name: opts.title,
    description: opts.description,
    isPartOf: { "@id": websiteId(origin) },
    about: { "@id": orgId(origin) },
  };
}

export function buildBreadcrumbSchema(items: { name: string; path: string }[], websiteUrl = SITE_ORIGIN) {
  const origin = websiteUrl.replace(/\/+$/, "");
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: buildAbsoluteUrl(item.path, origin),
    })),
  };
}

/**
 * Only call this for VERIFIED operational locations with real street addresses.
 */
export function buildLocalBusinessSchema(loc: VerifiedLocationInput, websiteUrl = SITE_ORIGIN) {
  if (!loc.verifiedAddress?.trim() || !loc.city?.trim()) return null;
  const origin = websiteUrl.replace(/\/+$/, "");
  const url = buildAbsoluteUrl(`/locations/${loc.slug}`, origin);
  const address: Record<string, unknown> = {
    "@type": "PostalAddress",
    streetAddress: loc.verifiedAddress.trim(),
    addressLocality: loc.city.trim(),
    addressCountry: loc.country.trim(),
  };
  if (loc.province?.trim()) address["addressRegion"] = loc.province.trim();
  if (loc.postalCode?.trim()) address["postalCode"] = loc.postalCode.trim();

  const schema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "@id": `${url}#localbusiness`,
    name: `AYMO — ${loc.name.trim()}`,
    url,
    parentOrganization: { "@id": orgId(origin) },
    address,
  };
  if (loc.description?.trim()) schema["description"] = loc.description.trim();
  const validImages = (loc.images || [])
    .map((img) => img.trim())
    .filter((img) => img && (/^https?:\/\//i.test(img) || img.startsWith("/")))
    .map((img) => buildAbsoluteUrl(img, origin));
  if (validImages.length === 1) schema["image"] = validImages[0];
  else if (validImages.length > 1) schema["image"] = validImages;
  if (loc.phone?.trim()) schema["telephone"] = loc.phone.trim();
  if (loc.email?.trim()) schema["email"] = loc.email.trim();
  if (loc.businessHours?.trim()) schema["openingHours"] = loc.businessHours.trim();
  if (loc.googleMapsUrl?.trim() && /^https?:\/\//i.test(loc.googleMapsUrl.trim())) {
    schema["hasMap"] = loc.googleMapsUrl.trim();
  }
  if (
    loc.googleBusinessProfileUrl?.trim() &&
    /^https?:\/\//i.test(loc.googleBusinessProfileUrl.trim())
  ) {
    schema["sameAs"] = [loc.googleBusinessProfileUrl.trim()];
  }
  if (typeof loc.latitude === "number" && typeof loc.longitude === "number") {
    schema["geo"] = {
      "@type": "GeoCoordinates",
      latitude: loc.latitude,
      longitude: loc.longitude,
    };
  }
  const services = (loc.availableServices || []).map((s) => s.trim()).filter(Boolean);
  if (services.length > 0) {
    schema["makesOffer"] = services.map((serviceName) => ({
      "@type": "Offer",
      itemOffered: {
        "@type": "Service",
        name: serviceName,
      },
    }));
  }
  return schema;
}

export function buildServiceSchema(opts: {
  name: string;
  description: string;
  path: string;
  websiteUrl?: string;
}) {
  const origin = (opts.websiteUrl || SITE_ORIGIN).replace(/\/+$/, "");
  const url = buildAbsoluteUrl(opts.path, origin);
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": `${url}#service`,
    name: opts.name,
    description: opts.description,
    url,
    provider: { "@id": orgId(origin) },
  };
}

export function buildPersonSchema(opts: {
  name: string;
  role: string;
  path: string;
  image?: string;
  description?: string;
  websiteUrl?: string;
}) {
  const origin = (opts.websiteUrl || SITE_ORIGIN).replace(/\/+$/, "");
  const url = buildAbsoluteUrl(opts.path, origin);
  const schema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Person",
    "@id": `${url}#person`,
    name: opts.name,
    jobTitle: opts.role,
    url,
    worksFor: { "@id": orgId(origin) },
  };
  if (opts.image?.trim()) schema["image"] = buildAbsoluteUrl(opts.image, origin);
  if (opts.description?.trim()) schema["description"] = opts.description.trim();
  return schema;
}

export function buildArticleSchema(opts: {
  title: string;
  description: string;
  path: string;
  image?: string;
  datePublished?: string;
  dateModified?: string;
  authorName?: string;
  authorRole?: string;
  authorPath?: string;
  articleSection?: string;
  inLanguage?: string;
  websiteUrl?: string;
}) {
  const origin = (opts.websiteUrl || SITE_ORIGIN).replace(/\/+$/, "");
  const url = buildAbsoluteUrl(opts.path, origin);
  const author: Record<string, unknown> = opts.authorName?.trim()
    ? {
        "@type": "Person",
        name: opts.authorName.trim(),
        ...(opts.authorRole?.trim() ? { jobTitle: opts.authorRole.trim() } : {}),
        ...(opts.authorPath?.trim() ? { url: buildAbsoluteUrl(opts.authorPath.trim(), origin) } : {}),
      }
    : {
        "@type": "Organization",
        name: "AYMO DIGITAL",
        url: `${origin}/`,
      };
  const schema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "@id": `${url}#article`,
    headline: opts.title,
    description: opts.description,
    mainEntityOfPage: { "@id": `${url}#webpage` },
    publisher: { "@id": orgId(origin) },
    author,
    inLanguage: opts.inLanguage?.trim() || "en-GB",
  };
  if (opts.articleSection?.trim()) schema["articleSection"] = opts.articleSection.trim();
  if (opts.image?.trim()) schema["image"] = buildAbsoluteUrl(opts.image, origin);
  if (opts.datePublished) schema["datePublished"] = opts.datePublished;
  if (opts.dateModified) schema["dateModified"] = opts.dateModified;
  return schema;
}

export function buildFaqSchema(items: { question: string; answer: string }[]) {
  const valid = items.filter((i) => i.question.trim() && i.answer.trim());
  if (valid.length === 0) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: valid.map((i) => ({
      "@type": "Question",
      name: i.question.trim(),
      acceptedAnswer: {
        "@type": "Answer",
        text: i.answer.trim(),
      },
    })),
  };
}

/**
 * Validates JSON-LD entities for missing @context/@type and duplicate @id references.
 */
export function validateSchemaGraph(entities: Array<Record<string, unknown> | null | undefined>): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];
  const seenIds = new Set<string>();

  for (const entity of entities) {
    if (!entity) continue;
    if (!entity["@context"]) errors.push(`Entity missing @context (${String(entity["@type"] || "unknown")}).`);
    if (!entity["@type"]) errors.push("Entity missing @type.");
    const id = typeof entity["@id"] === "string" ? entity["@id"] : "";
    if (id) {
      if (seenIds.has(id)) errors.push(`Duplicate @id detected: ${id}`);
      seenIds.add(id);
    }
  }

  return { valid: errors.length === 0, errors };
}
