import { dbSelect } from "@/lib/rest";
import { mergeByKey } from "@/lib/use-cms";
import {
  resolveServiceSlug,
  serviceBySlug,
  services as staticServices,
  type Service,
} from "@/lib/services-data";

export interface CmsServiceRow extends Record<string, unknown> {
  slug?: string;
  title?: string;
  description?: string;
  hero_image?: string | null;
  banner_image?: string | null;
  long_description?: string | null;
  features?: string[] | null;
  tags?: string[] | null;
  pricing_tiers?: { name?: string; price?: string; description?: string; features?: string[] }[] | null;
  process?: { step?: string; title?: string; description?: string }[] | null;
  faq?: { question?: string; answer?: string }[] | null;
}

const SERVICES_OPTS = {
  eq: { published: true },
  order: { column: "sort_order", ascending: true },
} as const;

function pickImage(row: CmsServiceRow, fallback?: string): string | undefined {
  const hero = typeof row.hero_image === "string" ? row.hero_image.trim() : "";
  if (hero) return hero;
  const banner = typeof row.banner_image === "string" ? row.banner_image.trim() : "";
  if (banner) return banner;
  return fallback;
}

export function mapCmsServiceRow(r: CmsServiceRow): Service | null {
  if (!r.slug || !r.title) return null;
  const canonicalSlug = resolveServiceSlug(String(r.slug));
  const base = serviceBySlug(canonicalSlug);
  const resolvedImage = pickImage(r, base?.image);
  const summary =
    (typeof r.description === "string" && r.description.trim()) ||
    base?.summary ||
    "";

  return {
    slug: canonicalSlug,
    title: String(r.title).trim(),
    headline: base?.headline ?? String(r.title).trim(),
    category: base?.category ?? "increase-sales",
    categoryName: base?.categoryName ?? "Increase Your Sales",
    summary,
    image: resolvedImage ?? "",
    imageAlt: base?.imageAlt ?? String(r.title).trim(),
    customerBenefits:
      Array.isArray(r.features) && r.features.length > 0
        ? r.features.map(String)
        : base?.customerBenefits ?? [],
    deliverables:
      Array.isArray(r.tags) && r.tags.length > 0
        ? r.tags.map(String)
        : base?.deliverables ?? [],
    turnaround: base?.turnaround ?? "Custom Timeline",
    pricing:
      Array.isArray(r.pricing_tiers) && r.pricing_tiers.length > 0
        ? r.pricing_tiers.map((t) => ({
            name: String(t.name || "Standard"),
            price: String(t.price || "Custom"),
            description: String(t.description || ""),
            features: Array.isArray(t.features) ? t.features.map(String) : [],
          }))
        : base?.pricing ?? [
            { name: "Custom", price: "Custom Quote", description: "Tailored scope", features: [] },
          ],
    process:
      Array.isArray(r.process) && r.process.length > 0
        ? r.process.map((p, i) => ({
            step: String(p.step || `0${i + 1}`),
            title: String(p.title || ""),
            description: String(p.description || ""),
          }))
        : base?.process ?? [],
    faqs:
      Array.isArray(r.faq) && r.faq.length > 0
        ? r.faq.map((f) => ({
            question: String(f.question || ""),
            answer: String(f.answer || ""),
          }))
        : base?.faqs ?? [],
    problemsSolved: base?.problemsSolved ?? [],
    techStack: base?.techStack ?? [],
    targetClient: base?.targetClient ?? "Growing Businesses",
  };
}

export function mapCmsServices(rows: CmsServiceRow[]): Service[] {
  const seen = new Set<string>();
  const mapped: Partial<Service>[] = [];
  for (const r of rows) {
    const item = mapCmsServiceRow(r);
    if (!item || seen.has(item.slug)) continue;
    seen.add(item.slug);
    mapped.push(item);
  }
  return mergeByKey(staticServices, mapped, (s) => s.slug);
}

/** Lightweight client-only cache so /services -> /services/$slug renders live DB images immediately. */
let clientServicesCache: { items: Service[]; isLive: boolean; ts: number } | null = null;
const CACHE_TTL_MS = 30_000;

export function setClientServicesCache(items: Service[], isLive: boolean): void {
  if (typeof window === "undefined") return;
  clientServicesCache = { items, isLive, ts: Date.now() };
}

export function clearClientServicesCache(): void {
  clientServicesCache = null;
}

export function getCachedServices(): { items: Service[]; isLive: boolean } | null {
  if (typeof window === "undefined" || !clientServicesCache) return null;
  if (Date.now() - clientServicesCache.ts > CACHE_TTL_MS) return null;
  return { items: clientServicesCache.items, isLive: clientServicesCache.isLive };
}

/**
 * Fetches published services from Supabase (SSR- and client-safe) and merges
 * live CMS fields (including admin-uploaded hero_image) over bundled defaults.
 */
export async function fetchPublishedServices(opts?: {
  bypassCache?: boolean;
}): Promise<{ services: Service[]; isLive: boolean }> {
  if (!opts?.bypassCache) {
    const cached = getCachedServices();
    if (cached && cached.isLive) {
      return { services: cached.items, isLive: true };
    }
  }

  const rows = await dbSelect<CmsServiceRow>("services", {
    eq: { ...SERVICES_OPTS.eq },
    order: { ...SERVICES_OPTS.order },
  });

  if (rows.length > 0) {
    const mapped = mapCmsServices(rows);
    setClientServicesCache(mapped, true);
    return { services: mapped, isLive: true };
  }

  return { services: staticServices, isLive: false };
}

/**
 * Fetches a single service by slug (or alias), preferring the live Supabase row
 * so admin-uploaded hero_image appears consistently in both card & detail hero.
 */
export async function fetchServiceBySlug(
  slug: string,
  opts?: { bypassCache?: boolean },
): Promise<{ service: Service; isLive: boolean } | null> {
  const canonical = resolveServiceSlug(slug);

  if (!opts?.bypassCache) {
    const cached = getCachedServices();
    if (cached && cached.isLive) {
      const hit = cached.items.find((s) => s.slug === canonical);
      if (hit) return { service: hit, isLive: true };
    }
  }

  // Try canonical slug first, then the original incoming slug in case the DB row uses an alias.
  const rows = await dbSelect<CmsServiceRow>("services", {
    eq: { published: true, slug: canonical },
    limit: 1,
  });
  let row = rows[0] ?? null;

  if (!row && slug !== canonical) {
    const aliasRows = await dbSelect<CmsServiceRow>("services", {
      eq: { published: true, slug },
      limit: 1,
    });
    row = aliasRows[0] ?? null;
  }

  if (row) {
    const mapped = mapCmsServiceRow(row);
    if (mapped) return { service: mapped, isLive: true };
  }

  const fallback = serviceBySlug(canonical);
  return fallback ? { service: fallback, isLive: false } : null;
}
