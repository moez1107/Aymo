import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/legacy-client";

export interface BrandExtendedMeta {
  founder_name?: string;
  founder_title?: string;
  partner_name?: string;
  partner_title?: string;
  secondary_phone?: string;
  support_email?: string;
  billing_email?: string;
  whatsapp_message?: string;
  locations_summary?: string;
}

export interface BrandSettingsRecord {
  id: string;
  brand_name: string;
  brand_logo: string;
  brand_description: string;
  brand_tagline: string;
  brand_history: string;
  business_experience: string;
  business_email: string;
  business_phone: string;
  whatsapp_number: string;
  website_url: string;
  primary_address: string;
  social_profiles: {
    linkedin: string;
    instagram: string;
    facebook: string;
    twitter: string;
    youtube: string;
    tiktok: string;
  };
  business_hours: Record<string, string>;
  company_images: string[];
  brand_colors: {
    primary: string;
    espresso: string;
    cocoa: string;
    copper: string;
  };
  default_seo_title: string;
  default_seo_description: string;
  default_og_image: string;
  organization_schema: BrandExtendedMeta & Record<string, unknown>;
}

/**
 * Unprovided contact info intentionally remains empty until entered by an administrator.
 * Zero hardcoded phones, emails, WhatsApp numbers, addresses, or social profiles.
 */
export const DEFAULT_BRAND_SETTINGS: BrandSettingsRecord = {
  id: "default",
  brand_name: "AYMO",
  brand_logo: "/aymo-logo.png",
  brand_description:
    "Digital engineering, marketing, and business automation partner helping businesses grow with measurable systems.",
  brand_tagline: "Digital Engineering & Business Growth Company",
  brand_history: "",
  business_experience: "3 years",
  business_email: "",
  business_phone: "",
  whatsapp_number: "",
  website_url: "https://aymo.digital",
  primary_address: "",
  social_profiles: {
    linkedin: "",
    instagram: "",
    facebook: "",
    twitter: "",
    youtube: "",
    tiktok: "",
  },
  business_hours: {},
  company_images: [],
  brand_colors: {
    primary: "#7c3aed",
    espresso: "#1e1b4b",
    cocoa: "#6b21a8",
    copper: "#9333ea",
  },
  default_seo_title: "AYMO — Digital Engineering & Business Growth Company",
  default_seo_description:
    "Attract more customers, generate qualified enquiries, and automate operations with practical digital engineering and marketing.",
  default_og_image: "/aymo-logo.png",
  organization_schema: {
    founder_name: "Moez Rehman",
    founder_title: "Founder & Managing Director",
    partner_name: "Malaika Jahangir",
    partner_title: "Partner & Creative Director",
    secondary_phone: "",
    support_email: "",
    billing_email: "",
    whatsapp_message: "",
    locations_summary: "",
  },
};

export type LocationVerificationStatus =
  | "pending_verification"
  | "verified"
  | "service_area_only"
  | "rejected";

export interface BusinessLocationRecord {
  id: string;
  slug: string;
  name: string;
  verified_address: string;
  city: string;
  province: string;
  country: string;
  postal_code: string;
  latitude: number | null;
  longitude: number | null;
  phone: string;
  email: string;
  business_hours: string;
  google_maps_url: string;
  description: string;
  available_services: string[];
  images: string[];
  google_business_profile_url: string;
  verification_status: LocationVerificationStatus;
  is_active: boolean;
  seo_title: string;
  meta_description: string;
  canonical_url: string;
  schema_json: Record<string, unknown>;
}

/**
 * Initial records requested by the owner — strictly pending verification, NOT official active branches.
 */
export const INITIAL_PENDING_LOCATIONS: BusinessLocationRecord[] = [
  {
    id: "seed-blue-area",
    slug: "blue-area-islamabad",
    name: "Blue Area, Islamabad",
    verified_address: "",
    city: "Islamabad",
    province: "Islamabad Capital Territory",
    country: "Pakistan",
    postal_code: "",
    latitude: null,
    longitude: null,
    phone: "",
    email: "",
    business_hours: "",
    google_maps_url: "",
    description: "Pending address and operational verification before publishing as an official branch.",
    available_services: [],
    images: [],
    google_business_profile_url: "",
    verification_status: "pending_verification",
    is_active: false,
    seo_title: "",
    meta_description: "",
    canonical_url: "",
    schema_json: {},
  },
  {
    id: "seed-moscow-plaza",
    slug: "moscow-plaza-sixth-road-rawalpindi",
    name: "Moscow Plaza, Sixth Road, Rawalpindi",
    verified_address: "",
    city: "Rawalpindi",
    province: "Punjab",
    country: "Pakistan",
    postal_code: "",
    latitude: null,
    longitude: null,
    phone: "",
    email: "",
    business_hours: "",
    google_maps_url: "",
    description: "Pending address and operational verification before publishing as an official branch.",
    available_services: [],
    images: [],
    google_business_profile_url: "",
    verification_status: "pending_verification",
    is_active: false,
    seo_title: "",
    meta_description: "",
    canonical_url: "",
    schema_json: {},
  },
  {
    id: "seed-techno-city-2",
    slug: "techno-city-2-rawat",
    name: "Techno City 2, Rawat",
    verified_address: "",
    city: "Rawat",
    province: "Punjab",
    country: "Pakistan",
    postal_code: "",
    latitude: null,
    longitude: null,
    phone: "",
    email: "",
    business_hours: "",
    google_maps_url: "",
    description: "Pending address and operational verification before publishing as an official branch.",
    available_services: [],
    images: [],
    google_business_profile_url: "",
    verification_status: "pending_verification",
    is_active: false,
    seo_title: "",
    meta_description: "",
    canonical_url: "",
    schema_json: {},
  },
  {
    id: "seed-rawat-hub",
    slug: "rawat-technology-hub",
    name: "Rawat Technology Hub, Rawat",
    verified_address: "",
    city: "Rawat",
    province: "Punjab",
    country: "Pakistan",
    postal_code: "",
    latitude: null,
    longitude: null,
    phone: "",
    email: "",
    business_hours: "",
    google_maps_url: "",
    description: "Pending address and operational verification before publishing as an official branch.",
    available_services: [],
    images: [],
    google_business_profile_url: "",
    verification_status: "pending_verification",
    is_active: false,
    seo_title: "",
    meta_description: "",
    canonical_url: "",
    schema_json: {},
  },
];

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const table = (name: string) => (supabase.from as any)(name);

export const BRAND_CACHE_KEY = "aymo_brand_settings_v1";
export const BRAND_UPDATE_EVENT = "aymo:brand-settings-updated";
const LOCATIONS_CACHE_KEY = "aymo_business_locations_v1";

function isMissingTableError(msg: string) {
  const lower = msg.toLowerCase();
  return lower.includes("does not exist") || lower.includes("relation") || lower.includes("schema cache");
}

/**
 * Best-effort audit logger for sensitive Brand / Location / SEO changes.
 * Silently skips if public.audit_logs has not been migrated yet.
 */
export async function logSeoAuditEvent(entry: {
  action: string;
  entityType: string;
  entityId?: string;
  details?: Record<string, unknown>;
}): Promise<void> {
  try {
    const { data: userRes } = await supabase.auth.getUser();
    const user = userRes?.user;
    await table("audit_logs").insert({
      actor_id: user?.id ?? null,
      actor_email: user?.email ?? "",
      action: entry.action,
      entity_type: entry.entityType,
      entity_id: entry.entityId ?? "",
      details: entry.details ?? {},
    });
  } catch {
    // Non-blocking: never fail a valid save if audit_logs table is absent or offline.
  }
}

function normalizeBrand(raw?: Partial<BrandSettingsRecord> | null): BrandSettingsRecord {
  if (!raw) return DEFAULT_BRAND_SETTINGS;
  return {
    ...DEFAULT_BRAND_SETTINGS,
    ...raw,
    social_profiles: {
      ...DEFAULT_BRAND_SETTINGS.social_profiles,
      ...(raw.social_profiles && typeof raw.social_profiles === "object" ? raw.social_profiles : {}),
    },
    brand_colors: {
      ...DEFAULT_BRAND_SETTINGS.brand_colors,
      ...(raw.brand_colors && typeof raw.brand_colors === "object" ? raw.brand_colors : {}),
    },
    business_hours:
      raw.business_hours && typeof raw.business_hours === "object" ? raw.business_hours : {},
    company_images: Array.isArray(raw.company_images)
      ? raw.company_images.map((s) => String(s).trim()).filter(Boolean)
      : [],
    organization_schema: {
      ...DEFAULT_BRAND_SETTINGS.organization_schema,
      ...(raw.organization_schema && typeof raw.organization_schema === "object"
        ? raw.organization_schema
        : {}),
    },
  };
}

/** Build a WhatsApp URL only when a real number has been configured by Admin. */
export function buildDynamicWhatsAppUrl(number?: string | null, message?: string): string {
  const digits = (number || "").replace(/[^\d]/g, "");
  if (!digits) return "";
  const text = message?.trim() ? `?text=${encodeURIComponent(message.trim())}` : "";
  return `https://wa.me/${digits}${text}`;
}

export function buildTelHref(phone?: string | null): string {
  const cleaned = (phone || "").replace(/[^\d+]/g, "");
  return cleaned ? `tel:${cleaned}` : "";
}

export function buildMailHref(email?: string | null): string {
  const cleaned = (email || "").trim();
  return cleaned ? `mailto:${cleaned}` : "";
}

type BrandSnapshot = {
  brand: BrandSettingsRecord;
  loading: boolean;
  dbMissing: boolean;
};

let brandSnapshot: BrandSnapshot = {
  brand: DEFAULT_BRAND_SETTINGS,
  loading: true,
  dbMissing: false,
};
let brandFetched = false;
let brandFetchPromise: Promise<void> | null = null;
let brandSubCount = 0;
let brandChannelSeq = 0;
let brandChannel: ReturnType<typeof supabase.channel> | null = null;
const brandListeners = new Set<(snap: BrandSnapshot) => void>();

function emitBrand(patch: Partial<BrandSnapshot>) {
  brandSnapshot = { ...brandSnapshot, ...patch };
  for (const listener of brandListeners) {
    listener(brandSnapshot);
  }
}

function writeBrandCache(next: BrandSettingsRecord) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(BRAND_CACHE_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(BRAND_UPDATE_EVENT, { detail: next }));
  } catch {
    // ignore storage quota errors
  }
}

function fetchSharedBrand(): Promise<void> {
  if (brandFetchPromise) return brandFetchPromise;
  brandFetchPromise = (async () => {
    try {
      const { data, error } = await table("brand_settings")
        .select("*")
        .eq("id", "default")
        .maybeSingle();
      if (error) {
        if (isMissingTableError(error.message || "")) {
          emitBrand({ dbMissing: true, loading: false });
        } else {
          emitBrand({ loading: false });
        }
        return;
      }
      if (data) {
        const merged = normalizeBrand(data as Partial<BrandSettingsRecord>);
        writeBrandCache(merged);
        emitBrand({ brand: merged, dbMissing: false, loading: false });
      } else {
        emitBrand({ loading: false });
      }
      brandFetched = true;
    } catch {
      emitBrand({ loading: false });
    } finally {
      brandFetchPromise = null;
    }
  })();
  return brandFetchPromise;
}

function onBrandLocalEvent(ev: Event) {
  const detail = (ev as CustomEvent<BrandSettingsRecord>).detail;
  if (detail) {
    emitBrand({ brand: normalizeBrand(detail) });
  }
}

function onBrandStorage(ev: StorageEvent) {
  if (ev.key === BRAND_CACHE_KEY && ev.newValue) {
    try {
      emitBrand({ brand: normalizeBrand(JSON.parse(ev.newValue) as Partial<BrandSettingsRecord>) });
    } catch {
      // ignore malformed storage value
    }
  }
}

function startBrandSubscription() {
  if (typeof window === "undefined") return;
  window.addEventListener(BRAND_UPDATE_EVENT, onBrandLocalEvent);
  window.addEventListener("storage", onBrandStorage);
  if (!brandChannel) {
    const channelName = `brand-settings-live-${++brandChannelSeq}`;
    brandChannel = supabase
      .channel(channelName)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "brand_settings", filter: "id=eq.default" },
        (payload) => {
          const row = payload.new as Partial<BrandSettingsRecord> | undefined;
          if (row) {
            const merged = normalizeBrand(row);
            writeBrandCache(merged);
            emitBrand({ brand: merged, dbMissing: false, loading: false });
          }
        },
      )
      .subscribe();
  }
}

function stopBrandSubscription() {
  if (typeof window === "undefined") return;
  window.removeEventListener(BRAND_UPDATE_EVENT, onBrandLocalEvent);
  window.removeEventListener("storage", onBrandStorage);
  if (brandChannel) {
    const ch = brandChannel;
    brandChannel = null;
    void supabase.removeChannel(ch);
  }
}

/**
 * Hydration-safe shared live hook for centralized Brand Settings.
 * Updates propagate instantly across Header, Footer, Contact, Legal, Portals, and Admin
 * via CustomEvent + cross-tab storage + a single ref-counted Supabase Realtime channel.
 */
export function useBrandSettings() {
  const [snap, setSnap] = useState<BrandSnapshot>({
    brand: DEFAULT_BRAND_SETTINGS,
    loading: true,
    dbMissing: false,
  });

  useEffect(() => {
    brandListeners.add(setSnap);

    if (brandSubCount === 0) {
      try {
        const cached = window.localStorage.getItem(BRAND_CACHE_KEY);
        if (cached) {
          brandSnapshot = {
            ...brandSnapshot,
            brand: normalizeBrand(JSON.parse(cached) as Partial<BrandSettingsRecord>),
          };
        }
      } catch {
        // ignore cache errors
      }
      startBrandSubscription();
    }
    brandSubCount += 1;
    setSnap(brandSnapshot);

    if (!brandFetched) {
      void fetchSharedBrand();
    }

    return () => {
      brandListeners.delete(setSnap);
      brandSubCount = Math.max(0, brandSubCount - 1);
      if (brandSubCount === 0) {
        stopBrandSubscription();
      }
    };
  }, []);

  async function save(next: BrandSettingsRecord): Promise<{ savedToDb: boolean; error?: string }> {
    const normalized = normalizeBrand(next);
    emitBrand({ brand: normalized });
    writeBrandCache(normalized);
    try {
      const { error } = await table("brand_settings").upsert(
        { ...normalized, id: "default", updated_at: new Date().toISOString() },
        { onConflict: "id" },
      );
      if (error) {
        if (isMissingTableError(error.message || "")) emitBrand({ dbMissing: true });
        return { savedToDb: false, error: error.message };
      }
      emitBrand({ dbMissing: false });
      void logSeoAuditEvent({
        action: "brand_settings.update",
        entityType: "brand_settings",
        entityId: "default",
        details: {
          brand_name: normalized.brand_name,
          has_email: Boolean(normalized.business_email?.trim()),
          has_phone: Boolean(normalized.business_phone?.trim()),
        },
      });
      return { savedToDb: true };
    } catch (err) {
      return { savedToDb: false, error: err instanceof Error ? err.message : "Failed to save" };
    }
  }

  return {
    brand: snap.brand,
    loading: snap.loading,
    dbMissing: snap.dbMissing,
    save,
  };
}

export function useBusinessLocations(options?: { onlyVerified?: boolean }) {
  const onlyVerified = Boolean(options?.onlyVerified);
  const [locations, setLocations] = useState<BusinessLocationRecord[]>(
    onlyVerified ? [] : INITIAL_PENDING_LOCATIONS,
  );
  const [loading, setLoading] = useState(true);
  const [dbMissing, setDbMissing] = useState(false);

  useEffect(() => {
    let active = true;
    try {
      const cached = window.localStorage.getItem(LOCATIONS_CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached) as BusinessLocationRecord[];
        setLocations(
          onlyVerified
            ? parsed.filter((l) => l.verification_status === "verified" && l.is_active)
            : parsed,
        );
      }
    } catch {
      // ignore
    }

    (async () => {
      try {
        let q = table("business_locations").select("*").order("created_at", { ascending: true });
        if (onlyVerified) {
          q = q.eq("verification_status", "verified").eq("is_active", true);
        }
        const { data, error } = await q;
        if (!active) return;
        if (error) {
          if (isMissingTableError(error.message || "")) setDbMissing(true);
          return;
        }
        if (Array.isArray(data) && data.length > 0) {
          setLocations(data as BusinessLocationRecord[]);
          if (!onlyVerified) {
            window.localStorage.setItem(LOCATIONS_CACHE_KEY, JSON.stringify(data));
          }
        }
      } catch {
        // graceful fallback
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [onlyVerified]);

  async function upsertLocation(record: BusinessLocationRecord): Promise<{ savedToDb: boolean; error?: string }> {
    // Enforce verification gate before setting active=true
    const safeRecord: BusinessLocationRecord = {
      ...record,
      is_active:
        record.verification_status === "verified" && Boolean(record.verified_address?.trim())
          ? record.is_active
          : false,
    };
    const nextList = locations.some((l) => l.id === safeRecord.id)
      ? locations.map((l) => (l.id === safeRecord.id ? safeRecord : l))
      : [...locations, safeRecord];
    setLocations(nextList);
    try {
      window.localStorage.setItem(LOCATIONS_CACHE_KEY, JSON.stringify(nextList));
    } catch {
      // ignore
    }
    try {
      const payload = { ...safeRecord, updated_at: new Date().toISOString() };
      const { error } = await table("business_locations").upsert(payload, { onConflict: "slug" });
      if (error) {
        if (isMissingTableError(error.message || "")) setDbMissing(true);
        return { savedToDb: false, error: error.message };
      }
      void logSeoAuditEvent({
        action: "business_locations.upsert",
        entityType: "business_locations",
        entityId: safeRecord.slug,
        details: {
          name: safeRecord.name,
          verification_status: safeRecord.verification_status,
          is_active: safeRecord.is_active,
        },
      });
      return { savedToDb: true };
    } catch (err) {
      return { savedToDb: false, error: err instanceof Error ? err.message : "Failed to save location" };
    }
  }

  async function deleteLocation(id: string): Promise<{ savedToDb: boolean; error?: string }> {
    const nextList = locations.filter((l) => l.id !== id);
    setLocations(nextList);
    try {
      window.localStorage.setItem(LOCATIONS_CACHE_KEY, JSON.stringify(nextList));
    } catch {
      // ignore
    }
    try {
      const { error } = await table("business_locations").delete().eq("id", id);
      if (error) return { savedToDb: false, error: error.message };
      void logSeoAuditEvent({
        action: "business_locations.delete",
        entityType: "business_locations",
        entityId: id,
      });
      return { savedToDb: true };
    } catch (err) {
      return { savedToDb: false, error: err instanceof Error ? err.message : "Failed to delete" };
    }
  }

  return { locations, loading, dbMissing, upsertLocation, deleteLocation };
}
