import type { BlogArticle } from "./blog-data";
import { slugifyCategory } from "./blog-data";
import type { Service } from "./services-data";
import type { InventoryUrl } from "./seo-inventory";
import type { BrandSettingsRecord, BusinessLocationRecord } from "./seo-store";

export interface ReadabilityStats {
  wordCount: number;
  sentenceCount: number;
  avgWordsPerSentence: number;
  syllableCount: number;
  /** Flesch-Kincaid Grade Level approximation (deterministic formula). */
  fkGrade: number;
  label: "Easy" | "Standard" | "Advanced" | "Dense";
}

export interface AeoCheckItem {
  key: string;
  label: string;
  passed: boolean;
  detail: string;
}

export interface ArticleAeoAnalysis {
  slug: string;
  title: string;
  category: string;
  url: string;
  date: string;
  readability: ReadabilityStats;
  sectionCount: number;
  questionHeadingCount: number;
  bulletCount: number;
  hasDirectSummary: boolean;
  hasInternalServiceLink: boolean;
  checks: AeoCheckItem[];
  passedCount: number;
  totalChecks: number;
}

export interface ServiceAeoAnalysis {
  slug: string;
  title: string;
  url: string;
  readability: ReadabilityStats;
  faqCount: number;
  hasImageAlt: boolean;
  checks: AeoCheckItem[];
  passedCount: number;
  totalChecks: number;
}

export interface GeoEntityCheck {
  key: string;
  label: string;
  passed: boolean;
  value: string;
  actionHint: string;
}

export interface CannibalizationWarning {
  keyword: string;
  urls: string[];
  reason: string;
}

export interface InternalLinkSuggestion {
  fromUrl: string;
  fromTitle: string;
  toUrl: string;
  toTitle: string;
  anchorText: string;
  reason: string;
}

export interface TopicCluster {
  serviceSlug: string;
  serviceTitle: string;
  serviceUrl: string;
  categories: string[];
  articles: { slug: string; title: string; url: string; category: string }[];
  status: "strong" | "developing" | "gap";
}

export interface ImageSeoCheck {
  loc: string;
  filename: string;
  isHttps: boolean;
  isModernFormat: boolean;
  filenameIssues: string[];
  altIssues: string[];
  titleIssues: string[];
  allIssues: string[];
}

export function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function countSyllables(word: string): number {
  const clean = word.toLowerCase().replace(/[^a-z]/g, "");
  if (clean.length <= 3) return clean.length > 0 ? 1 : 0;
  const trimmed = clean.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "").replace(/^y/, "");
  const matches = trimmed.match(/[aeiouy]{1,2}/g);
  return Math.max(1, matches ? matches.length : 1);
}

export function computeReadability(text: string): ReadabilityStats {
  const normalized = text.replace(/\s+/g, " ").trim();
  if (!normalized) {
    return {
      wordCount: 0,
      sentenceCount: 0,
      avgWordsPerSentence: 0,
      syllableCount: 0,
      fkGrade: 0,
      label: "Easy",
    };
  }
  const words = normalized.split(" ").filter((w) => /[a-z0-9]/i.test(w));
  const wordCount = words.length;
  const sentences = normalized
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const sentenceCount = Math.max(1, sentences.length);
  const avgWordsPerSentence = Number((wordCount / sentenceCount).toFixed(1));
  const syllableCount = words.reduce((sum, w) => sum + countSyllables(w), 0);
  const rawGrade = 0.39 * (wordCount / sentenceCount) + 11.8 * (syllableCount / Math.max(1, wordCount)) - 15.59;
  const fkGrade = Number(Math.max(1, Math.min(20, rawGrade)).toFixed(1));

  let label: ReadabilityStats["label"] = "Standard";
  if (fkGrade < 7) label = "Easy";
  else if (fkGrade <= 10.5) label = "Standard";
  else if (fkGrade <= 13.5) label = "Advanced";
  else label = "Dense";

  return {
    wordCount,
    sentenceCount,
    avgWordsPerSentence,
    syllableCount,
    fkGrade,
    label,
  };
}

const QUESTION_PREFIX_RE = /^(what|why|how|when|where|who|which|can|does|do|is|are|should|will)\b/i;

export function analyzeArticleAeo(article: BlogArticle): ArticleAeoAnalysis {
  const fullText = [
    article.summary,
    article.intro,
    ...article.sections.flatMap((s) => [s.heading, ...s.paragraphs, ...(s.points ?? [])]),
  ].join(". ");

  const readability = computeReadability(fullText);
  const sectionCount = article.sections.length;
  const questionHeadingCount = article.sections.filter(
    (s) => s.heading.includes("?") || QUESTION_PREFIX_RE.test(s.heading.trim()),
  ).length;
  const bulletCount = article.sections.reduce((sum, s) => sum + (s.points?.length ?? 0), 0);
  const hasDirectSummary =
    article.summary.trim().length >= 60 && article.summary.trim().length <= 260;
  const hasInternalServiceLink = Boolean(article.serviceSlug?.trim());
  const hasEntityMention = /\baymo\b/i.test(fullText) || /\baymo\b/i.test(article.title);

  const checks: AeoCheckItem[] = [
    {
      key: "direct_summary",
      label: "Direct answer summary (60–260 chars)",
      passed: hasDirectSummary,
      detail: hasDirectSummary
        ? `${article.summary.trim().length} chars ready for featured/AI extraction.`
        : `Currently ${article.summary.trim().length} chars — target 60–260 concise characters.`,
    },
    {
      key: "structured_sections",
      label: "Clear section hierarchy (3+ H2s)",
      passed: sectionCount >= 3,
      detail: `${sectionCount} H2 section(s) found.`,
    },
    {
      key: "question_headings",
      label: "Question or intent-led H2 headings",
      passed: questionHeadingCount >= 1,
      detail:
        questionHeadingCount >= 1
          ? `${questionHeadingCount} heading(s) phrased around direct user questions.`
          : "Phrase at least one H2 as a natural question (What / Why / How).",
    },
    {
      key: "bullet_lists",
      label: "Scannable bullet takeaways (4+ points)",
      passed: bulletCount >= 4,
      detail: `${bulletCount} bullet point(s) across sections.`,
    },
    {
      key: "depth",
      label: "Substantial depth (450+ words)",
      passed: readability.wordCount >= 450,
      detail: `${readability.wordCount} words · Avg ${readability.avgWordsPerSentence} words/sentence (${readability.label}, Grade ${readability.fkGrade}).`,
    },
    {
      key: "internal_service_link",
      label: "Contextual link to core service",
      passed: hasInternalServiceLink,
      detail: hasInternalServiceLink
        ? `Links to /services/${article.serviceSlug}.`
        : "Assign a related serviceSlug to reinforce topical clusters.",
    },
    {
      key: "freshness",
      label: "Published/updated date present",
      passed: Boolean(article.date?.trim()),
      detail: article.date ? `Dated ${article.date}.` : "Add a real publication/revision date.",
    },
    {
      key: "entity_clarity",
      label: "Clear brand attribution",
      passed: hasEntityMention,
      detail: hasEntityMention
        ? "Brand entity appears in article context."
        : "Mention AYMO naturally where first-party methodology is described.",
    },
  ];

  const passedCount = checks.filter((c) => c.passed).length;

  return {
    slug: article.slug,
    title: article.title,
    category: article.category,
    url: `/blog/${article.slug}`,
    date: article.date,
    readability,
    sectionCount,
    questionHeadingCount,
    bulletCount,
    hasDirectSummary,
    hasInternalServiceLink,
    checks,
    passedCount,
    totalChecks: checks.length,
  };
}

export function analyzeServiceAeo(service: Service): ServiceAeoAnalysis {
  const faqText = (service.faqs ?? []).map((f) => `${f.question}. ${f.answer}`).join(". ");
  const fullText = [service.headline, service.summary, faqText].join(". ");
  const readability = computeReadability(fullText);
  const faqCount = service.faqs?.length ?? 0;
  const hasImageAlt = Boolean(service.imageAlt?.trim() && service.imageAlt.trim().length >= 10);

  const checks: AeoCheckItem[] = [
    {
      key: "summary",
      label: "Clear service value summary",
      passed: service.summary.trim().length >= 60,
      detail: `${service.summary.trim().length} chars in summary.`,
    },
    {
      key: "faqs",
      label: "FAQ block for answer engines (3+ Q&As)",
      passed: faqCount >= 3,
      detail: `${faqCount} FAQ item(s) published on page.`,
    },
    {
      key: "headline",
      label: "Descriptive H1 headline",
      passed: service.headline.trim().length >= 15,
      detail: service.headline.trim() || "Missing headline.",
    },
    {
      key: "image_alt",
      label: "Accessible descriptive image alt text",
      passed: hasImageAlt,
      detail: hasImageAlt ? service.imageAlt : "Add descriptive alt text (10+ chars).",
    },
  ];

  return {
    slug: service.slug,
    title: service.title,
    url: `/services/${service.slug}`,
    readability,
    faqCount,
    hasImageAlt,
    checks,
    passedCount: checks.filter((c) => c.passed).length,
    totalChecks: checks.length,
  };
}

export function analyzeGeoEntityConsistency(
  brand: BrandSettingsRecord,
  locations: BusinessLocationRecord[],
): GeoEntityCheck[] {
  const socialUrls = Object.values(brand.social_profiles || {}).filter((u) => Boolean(u?.trim()));
  const verifiedLocations = locations.filter(
    (l) => l.verification_status === "verified" && l.is_active && Boolean(l.verified_address?.trim()),
  );
  const founder = String(brand.organization_schema?.founder_name || "").trim();
  const partner = String(brand.organization_schema?.partner_name || "").trim();

  return [
    {
      key: "brand_identity",
      label: "Canonical brand name & tagline",
      passed: Boolean(brand.brand_name?.trim() && brand.brand_tagline?.trim()),
      value: brand.brand_name ? `${brand.brand_name} — ${brand.brand_tagline || "no tagline"}` : "Incomplete",
      actionHint: "Set brand name and tagline in Brand Settings.",
    },
    {
      key: "brand_description",
      label: "Entity summary (80+ chars)",
      passed: Boolean(brand.brand_description && brand.brand_description.trim().length >= 80),
      value: `${brand.brand_description?.trim().length ?? 0} chars`,
      actionHint: "Write a clear, factual summary describing what AYMO does and whom it serves.",
    },
    {
      key: "experience",
      label: "Verified operating experience stated",
      passed: Boolean(brand.business_experience?.trim()),
      value: brand.business_experience || "Not set",
      actionHint: "Keep experience aligned to factual operating history (3 years).",
    },
    {
      key: "leadership",
      label: "Founder & Partner attribution accurate",
      passed: Boolean(founder && partner),
      value: founder && partner ? `${founder} (Founder), ${partner} (Partner)` : "Missing name",
      actionHint: "Maintain accurate leadership roles in Brand Settings & /directors.",
    },
    {
      key: "contact_info",
      label: "Official email & phone configured",
      passed: Boolean(brand.business_email?.trim() && brand.business_phone?.trim()),
      value:
        brand.business_email && brand.business_phone
          ? "Both configured"
          : brand.business_email || brand.business_phone
            ? "Partially configured"
            : "Empty (awaiting admin input)",
      actionHint: "Enter verified email and phone in Brand Settings (never hardcoded).",
    },
    {
      key: "same_as",
      label: "Official social profiles (sameAs links)",
      passed: socialUrls.length >= 2,
      value: `${socialUrls.length} profile URL(s) configured`,
      actionHint: "Add official LinkedIn, Instagram, Facebook, and YouTube URLs in Brand Settings.",
    },
    {
      key: "locations",
      label: "Verified physical locations (no fake branches)",
      passed: verifiedLocations.length >= 1,
      value: `${verifiedLocations.length} verified / ${locations.length} total records`,
      actionHint: "Verify real street addresses before publishing branches in Location Manager.",
    },
    {
      key: "llms_txt",
      label: "Machine-readable /llms.txt & /humans.txt endpoints",
      passed: true,
      value: "Live & dynamic",
      actionHint: "Review periodically so only verified public pages appear in /llms.txt.",
    },
  ];
}

export function detectKeywordCannibalization(inventory: InventoryUrl[]): CannibalizationWarning[] {
  const byKeyword = new Map<string, string[]>();
  for (const page of inventory) {
    const kw = page.primaryKeyword?.trim().toLowerCase();
    if (!kw || kw.length < 4) continue;
    const list = byKeyword.get(kw) ?? [];
    if (!list.includes(page.url)) list.push(page.url);
    byKeyword.set(kw, list);
  }

  const warnings: CannibalizationWarning[] = [];
  for (const [keyword, urls] of byKeyword.entries()) {
    if (urls.length > 1) {
      warnings.push({
        keyword,
        urls,
        reason: "Multiple indexable URLs target the exact same primary keyword.",
      });
    }
  }
  return warnings;
}

export function suggestInternalLinks(
  articleList: BlogArticle[],
  serviceList: Service[],
): InternalLinkSuggestion[] {
  const suggestions: InternalLinkSuggestion[] = [];
  const serviceMap = new Map(serviceList.map((s) => [s.slug, s]));

  for (const article of articleList) {
    const service = serviceMap.get(article.serviceSlug);
    if (service) {
      suggestions.push({
        fromUrl: `/blog/${article.slug}`,
        fromTitle: article.title,
        toUrl: `/services/${service.slug}`,
        toTitle: service.title,
        anchorText: service.title,
        reason: "Connect informational guide directly to its commercial service hub.",
      });
    }
    const catSlug = slugifyCategory(article.category);
    suggestions.push({
      fromUrl: `/blog/${article.slug}`,
      fromTitle: article.title,
      toUrl: `/blog/category/${catSlug}`,
      toTitle: `${article.category} archive`,
      anchorText: `${article.category} guides`,
      reason: "Reinforce topical category hierarchy via hub-and-spoke linking.",
    });
  }

  return suggestions;
}

export function buildTopicClusters(
  articleList: BlogArticle[],
  serviceList: Service[],
): TopicCluster[] {
  return serviceList.map((srv) => {
    const linked = articleList.filter((a) => a.serviceSlug === srv.slug);
    const categories = Array.from(new Set(linked.map((a) => a.category)));
    const status: TopicCluster["status"] =
      linked.length >= 2 ? "strong" : linked.length === 1 ? "developing" : "gap";
    return {
      serviceSlug: srv.slug,
      serviceTitle: srv.title,
      serviceUrl: `/services/${srv.slug}`,
      categories,
      articles: linked.map((a) => ({
        slug: a.slug,
        title: a.title,
        url: `/blog/${a.slug}`,
        category: a.category,
      })),
      status,
    };
  });
}

const MODERN_IMAGE_EXT_RE = /\.(webp|avif|svg)(\?.*)?$/i;
const GENERIC_HASH_FILENAME_RE = /^[a-f0-9_-]{18,}\./i;

export function analyzeImageAsset(loc: string, alt: string, title: string): ImageSeoCheck {
  const cleanLoc = loc.trim();
  const isHttps = cleanLoc.startsWith("https://");
  const isExternalUnsplash = /images\.unsplash\.com/i.test(cleanLoc);
  const pathPart = cleanLoc.split("?")[0] ?? cleanLoc;
  const filename = pathPart.split("/").pop() || cleanLoc;
  const isModernFormat = isExternalUnsplash || MODERN_IMAGE_EXT_RE.test(filename);

  const filenameIssues: string[] = [];
  if (!isExternalUnsplash) {
    if (/\s|%20/.test(filename)) filenameIssues.push("Filename contains spaces");
    if (/[A-Z]/.test(filename)) filenameIssues.push("Filename has uppercase letters");
    if (GENERIC_HASH_FILENAME_RE.test(filename)) {
      filenameIssues.push("Generic hash-style filename (consider descriptive kebab-case)");
    }
    if (!isModernFormat && /\.(jpg|jpeg|png)$/i.test(filename)) {
      filenameIssues.push("Consider WebP/AVIF for smaller transfer size");
    }
  }

  const altIssues: string[] = [];
  if (!alt?.trim()) altIssues.push("Missing alt text");
  else if (alt.trim().length < 10) altIssues.push("Alt text very short (<10 chars)");
  else if (alt.trim().length > 140) altIssues.push("Alt text overly long (>140 chars)");

  const titleIssues: string[] = [];
  if (!title?.trim()) titleIssues.push("Missing image title");

  const allIssues = [
    ...(!isHttps ? ["Non-HTTPS image URL"] : []),
    ...filenameIssues,
    ...altIssues,
    ...titleIssues,
  ];

  return {
    loc: cleanLoc,
    filename,
    isHttps,
    isModernFormat,
    filenameIssues,
    altIssues,
    titleIssues,
    allIssues,
  };
}
