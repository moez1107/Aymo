/**
 * AYMO DIGITAL — Static brand identity constants.
 * Contact details (phone, email, WhatsApp, addresses, social URLs) are intentionally
 * empty here so they are ALWAYS managed dynamically from Admin → Brand Settings.
 */

export const BRAND = {
  /** Legal / display company name */
  name: "AYMO DIGITAL",

  /** Short tagline used in fallback meta descriptions and sub-headings */
  tagline: "Digital Engineering & Business Growth Company",

  /** Canonical production origin — no trailing slash */
  url: "https://aymo.digital",

  /** Absolute path to the main logo file served from /public */
  logo: "https://aymo.digital/aymo-logo.png",

  /** Default OG / Twitter card image */
  ogImage: "https://aymo.digital/aymo-logo.png",

  /** Dynamic contact details — populated exclusively from Admin Brand Settings */
  contact: {
    emailGeneral: "",
    emailSupport: "",
    emailBilling: "",
    phonePK: "",
    phonePKDisplay: "",
    phoneUK: "",
    phoneUKDisplay: "",
  },

  /** Verified office addresses — populated exclusively from Admin Locations Manager */
  addresses: [] as ReadonlyArray<{
    label: string;
    street: string;
    city: string;
    country: string;
  }>,

  /** Leadership — accurately reflects Founder & Partner roles */
  founders: [{ name: "Moez Rehman", title: "Founder & Managing Director" }],
  partners: [{ name: "Malaika Jahangir", title: "Partner & Creative Director" }],

  /** Social media profiles — populated exclusively from Admin Brand Settings */
  social: {
    linkedin: "",
    instagram: "",
    facebook: "",
    twitter: "",
  },

  /** Portal name suffixes for <title> tags */
  portals: {
    client: "AYMO DIGITAL Client Portal",
    staff: "AYMO DIGITAL Team Portal",
    admin: "AYMO DIGITAL Admin",
    department: "AYMO DIGITAL Department Portal",
  },
} as const;

/** Convenience re-exports matching legacy API so existing imports keep working */
export const SITE_URL = BRAND.url;
export const SITE_NAME = BRAND.name;
export const SITE_LOGO = BRAND.logo;
export const SITE_OG_IMAGE = BRAND.ogImage;
export const PHONE_PK = BRAND.contact.phonePK;
export const PHONE_UK = BRAND.contact.phoneUK;
export const PHONE_PK_DISPLAY = BRAND.contact.phonePKDisplay;
export const PHONE_UK_DISPLAY = BRAND.contact.phoneUKDisplay;
export const EMAIL = BRAND.contact.emailGeneral;

/** Build an absolute URL from an app path. */
export function abs(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  return `${BRAND.url}${path.startsWith("/") ? path : `/${path}`}`;
}

/** BreadcrumbList JSON-LD helper. */
export function breadcrumbLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: abs(item.path),
    })),
  };
}
