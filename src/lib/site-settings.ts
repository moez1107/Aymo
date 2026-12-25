import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/legacy-client";

export interface CustomSiteLink {
  id: string;
  label: string;
  url: string;
  placement: "navbar" | "footer" | "both";
}

export interface SocialLinks {
  instagram: string;
  linkedin: string;
  facebook: string;
  youtube: string;
  twitter: string;
  tiktok: string;
}

export interface SiteSettings {
  id: string;
  brand_name: string;
  brand_highlight: string;
  logo_url: string;
  announcement_enabled: boolean;
  announcement_text: string;
  nav_cta_label: string;
  nav_cta_url: string;
  whatsapp_number: string;
  whatsapp_message: string;
  phone_primary: string;
  phone_secondary: string;
  email: string;
  locations: string;
  hero_eyebrow: string;
  hero_headline: string;
  hero_brand_highlight: string;
  hero_typewriter_words: string[];
  hero_description: string;
  hero_primary_cta_label: string;
  hero_primary_cta_url: string;
  hero_secondary_cta_label: string;
  hero_secondary_cta_url: string;
  footer_tagline: string;
  social_links: SocialLinks;
  custom_links: CustomSiteLink[];
}

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  id: "default",
  brand_name: "AYMO",
  brand_highlight: "DIGITAL",
  logo_url: "/aymo-logo.png",
  announcement_enabled: true,
  announcement_text:
    "WE HELP BUSINESSES GROW: Practical digital solutions to attract customers, increase sales & automate operations",
  nav_cta_label: "Let's Talk",
  nav_cta_url: "/contact",
  whatsapp_number: "923173712950",
  whatsapp_message: "Hi AYMO Digital, I'd like to discuss my business growth.",
  phone_primary: "+92 317 3712950",
  phone_secondary: "+44 7717 229638",
  email: "info@aymo.digital",
  locations: "",
  hero_eyebrow: "Growth, backed by insight",
  hero_headline: "Grow your business with",
  hero_brand_highlight: "Aymo Digital",
  hero_typewriter_words: ["advanced marketing", "smarter strategy", "creative growth"],
  hero_description:
    "Clear strategy, memorable creative and advanced marketing that turns attention into sustainable growth.",
  hero_primary_cta_label: "Explore services",
  hero_primary_cta_url: "/services",
  hero_secondary_cta_label: "View our work",
  hero_secondary_cta_url: "/work",
  footer_tagline:
    "AYMO DIGITAL is a digital engineering and business growth partner. We help businesses attract more customers, generate qualified enquiries, increase sales, and operate more efficiently with practical digital solutions.",
  social_links: {
    instagram: "",
    linkedin: "",
    facebook: "",
    youtube: "",
    twitter: "",
    tiktok: "",
  },
  custom_links: [],
};

const STORAGE_KEY = "aymo_site_settings_v1";
const UPDATE_EVENT = "aymo:site-settings-updated";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const settingsTable = () => (supabase.from as any)("site_settings");

function normalizeSettings(raw?: Partial<SiteSettings> | null): SiteSettings {
  if (!raw) return DEFAULT_SITE_SETTINGS;
  return {
    ...DEFAULT_SITE_SETTINGS,
    ...raw,
    hero_typewriter_words:
      Array.isArray(raw.hero_typewriter_words) && raw.hero_typewriter_words.length > 0
        ? raw.hero_typewriter_words.map((w) => String(w).trim()).filter(Boolean)
        : DEFAULT_SITE_SETTINGS.hero_typewriter_words,
    social_links: {
      ...DEFAULT_SITE_SETTINGS.social_links,
      ...(raw.social_links && typeof raw.social_links === "object" ? raw.social_links : {}),
    },
    custom_links: Array.isArray(raw.custom_links)
      ? raw.custom_links.filter((l) => l && typeof l.label === "string" && typeof l.url === "string")
      : [],
  };
}

function readCachedSettings(): SiteSettings | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return normalizeSettings(JSON.parse(raw) as Partial<SiteSettings>);
  } catch {
    return null;
  }
}

function writeCachedSettings(next: SiteSettings) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(UPDATE_EVENT, { detail: next }));
  } catch {
    // ignore storage quota errors
  }
}

export function buildWhatsAppUrl(number: string, message?: string): string {
  const digits = (number || "").replace(/[^\d]/g, "");
  if (!digits) return "";
  const text = message?.trim() ? `?text=${encodeURIComponent(message.trim())}` : "";
  return `https://wa.me/${digits}${text}`;
}

export function isExternalUrl(url: string): boolean {
  return /^(https?:|mailto:|tel:)/i.test(url.trim());
}

type SettingsSnapshot = {
  settings: SiteSettings;
  loadedFromDb: boolean;
  dbTableMissing: boolean;
  dbErrorMessage: string | null;
};

let sharedSnapshot: SettingsSnapshot = {
  settings: DEFAULT_SITE_SETTINGS,
  loadedFromDb: false,
  dbTableMissing: false,
  dbErrorMessage: null,
};
let hasFetchedRemote = false;
let fetchPromise: Promise<void> | null = null;
let subscriberCount = 0;
let channelSeq = 0;
let sharedChannel: ReturnType<typeof supabase.channel> | null = null;
const snapshotListeners = new Set<(snap: SettingsSnapshot) => void>();

function emitSnapshot(patch: Partial<SettingsSnapshot>) {
  sharedSnapshot = { ...sharedSnapshot, ...patch };
  for (const listener of snapshotListeners) {
    listener(sharedSnapshot);
  }
}

function fetchSharedRemote(): Promise<void> {
  if (fetchPromise) return fetchPromise;
  fetchPromise = (async () => {
    try {
      const { data, error } = await settingsTable()
        .select("*")
        .eq("id", "default")
        .maybeSingle();

      if (error) {
        const msg = error.message || "";
        const lower = msg.toLowerCase();
        const isMissing =
          lower.includes("does not exist") ||
          lower.includes("42p01") ||
          lower.includes("pgrst205") ||
          lower.includes("could not find the table") ||
          lower.includes("schema cache");
        emitSnapshot({ dbTableMissing: isMissing, dbErrorMessage: msg });
        return;
      }

      if (data) {
        const merged = normalizeSettings(data as Partial<SiteSettings>);
        writeCachedSettings(merged);
        emitSnapshot({
          settings: merged,
          loadedFromDb: true,
          dbTableMissing: false,
          dbErrorMessage: null,
        });
      } else {
        emitSnapshot({ dbTableMissing: false, dbErrorMessage: null });
      }
      hasFetchedRemote = true;
    } catch (err) {
      emitSnapshot({
        dbErrorMessage: err instanceof Error ? err.message : "Could not load site settings",
      });
    } finally {
      fetchPromise = null;
    }
  })();
  return fetchPromise;
}

export function reloadSiteSettings(): Promise<void> {
  hasFetchedRemote = false;
  return fetchSharedRemote();
}

function onSharedLocalUpdate(ev: Event) {
  const detail = (ev as CustomEvent<SiteSettings>).detail;
  if (detail) {
    emitSnapshot({ settings: normalizeSettings(detail) });
  }
}

function onSharedStorage(ev: StorageEvent) {
  if (ev.key === STORAGE_KEY && ev.newValue) {
    try {
      emitSnapshot({ settings: normalizeSettings(JSON.parse(ev.newValue) as Partial<SiteSettings>) });
    } catch {
      // ignore malformed storage value
    }
  }
}

function onBrandSettingsSync(ev: Event) {
  const b = (ev as CustomEvent<Record<string, unknown>>).detail;
  if (!b) return;
  const orgMeta = (b["organization_schema"] && typeof b["organization_schema"] === "object"
    ? (b["organization_schema"] as Record<string, string>)
    : {}) as Record<string, string>;
  const socials = (b["social_profiles"] && typeof b["social_profiles"] === "object"
    ? (b["social_profiles"] as Partial<SocialLinks>)
    : {}) as Partial<SocialLinks>;
  const nonEmpty = (val: unknown): string | undefined =>
    typeof val === "string" && val.trim() ? val.trim() : undefined;
  const mergedSocials: SocialLinks = { ...sharedSnapshot.settings.social_links };
  for (const key of Object.keys(mergedSocials) as Array<keyof SocialLinks>) {
    const incoming = nonEmpty(socials[key]);
    if (incoming) mergedSocials[key] = incoming;
  }
  const merged = normalizeSettings({
    ...sharedSnapshot.settings,
    brand_name: nonEmpty(b["brand_name"]) ?? sharedSnapshot.settings.brand_name,
    logo_url: nonEmpty(b["brand_logo"]) ?? sharedSnapshot.settings.logo_url,
    email: nonEmpty(b["business_email"]) ?? sharedSnapshot.settings.email,
    phone_primary: nonEmpty(b["business_phone"]) ?? sharedSnapshot.settings.phone_primary,
    phone_secondary: nonEmpty(orgMeta["secondary_phone"]) ?? sharedSnapshot.settings.phone_secondary,
    whatsapp_number: nonEmpty(b["whatsapp_number"]) ?? sharedSnapshot.settings.whatsapp_number,
    whatsapp_message: nonEmpty(orgMeta["whatsapp_message"]) ?? sharedSnapshot.settings.whatsapp_message,
    locations:
      nonEmpty(orgMeta["locations_summary"]) ??
      nonEmpty(b["primary_address"]) ??
      sharedSnapshot.settings.locations,
    footer_tagline: nonEmpty(b["brand_description"]) ?? sharedSnapshot.settings.footer_tagline,
    social_links: mergedSocials,
  });
  emitSnapshot({ settings: merged });
}

function startSharedSubscription() {
  if (typeof window === "undefined") return;
  window.addEventListener(UPDATE_EVENT, onSharedLocalUpdate);
  window.addEventListener("aymo:brand-settings-updated", onBrandSettingsSync);
  window.addEventListener("storage", onSharedStorage);

  if (!sharedChannel) {
    const channelName = `site-settings-live-${++channelSeq}`;
    sharedChannel = supabase
      .channel(channelName)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "site_settings", filter: "id=eq.default" },
        (payload) => {
          const row = payload.new as Partial<SiteSettings> | undefined;
          if (row) {
            const merged = normalizeSettings(row);
            writeCachedSettings(merged);
            emitSnapshot({ settings: merged, loadedFromDb: true, dbTableMissing: false });
          }
        },
      )
      .subscribe();
  }
}

function stopSharedSubscription() {
  if (typeof window === "undefined") return;
  window.removeEventListener(UPDATE_EVENT, onSharedLocalUpdate);
  window.removeEventListener("aymo:brand-settings-updated", onBrandSettingsSync);
  window.removeEventListener("storage", onSharedStorage);

  if (sharedChannel) {
    const ch = sharedChannel;
    sharedChannel = null;
    void supabase.removeChannel(ch);
  }
}

/**
 * Hydration-safe live site settings hook.
 * Always renders DEFAULT_SITE_SETTINGS on SSR, then hydrates from localStorage + Supabase
 * via a single shared ref-counted subscription so multiple consumers never collide on
 * the same Realtime channel topic.
 */
export function useSiteSettings(): SettingsSnapshot {
  const [snapshot, setSnapshot] = useState<SettingsSnapshot>({
    settings: DEFAULT_SITE_SETTINGS,
    loadedFromDb: false,
    dbTableMissing: false,
    dbErrorMessage: null,
  });

  useEffect(() => {
    snapshotListeners.add(setSnapshot);

    if (subscriberCount === 0) {
      const cached = readCachedSettings();
      if (cached) {
        sharedSnapshot = { ...sharedSnapshot, settings: cached };
      }
      startSharedSubscription();
    }
    subscriberCount += 1;

    // Immediately sync this consumer with the latest hydrated snapshot
    setSnapshot(sharedSnapshot);

    if (!hasFetchedRemote) {
      void fetchSharedRemote();
    }

    return () => {
      snapshotListeners.delete(setSnapshot);
      subscriberCount = Math.max(0, subscriberCount - 1);
      if (subscriberCount === 0) {
        stopSharedSubscription();
      }
    };
  }, []);

  return snapshot;
}

export async function saveSiteSettings(
  next: SiteSettings,
): Promise<{ ok: boolean; savedToDb: boolean; error?: string }> {
  const normalized = normalizeSettings(next);
  // Always update local cache & live listeners instantly
  writeCachedSettings(normalized);

  try {
    const { error } = await settingsTable().upsert(
      {
        ...normalized,
        id: "default",
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" },
    );

    if (error) {
      return {
        ok: true,
        savedToDb: false,
        error: error.message,
      };
    }

    return { ok: true, savedToDb: true };
  } catch (err) {
    return {
      ok: true,
      savedToDb: false,
      error: err instanceof Error ? err.message : "Could not save to database.",
    };
  }
}
