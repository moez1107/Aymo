import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Code2,
  Globe2,
  MapPin,
  Plus,
  Save,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  useBrandSettings,
  useBusinessLocations,
  type BusinessLocationRecord,
  type LocationVerificationStatus,
} from "@/lib/seo-store";
import { buildLocalBusinessSchema } from "@/lib/schema-engine";
import { buildAbsoluteUrl } from "@/lib/seo-inventory";
import { services } from "@/lib/services-data";

export const Route = createFileRoute("/_authenticated/admin/seo/locations")({
  component: AdminLocationsPage,
});

const inputCls =
  "mt-1 w-full rounded-lg border border-espresso/15 bg-white/85 px-3 py-1.5 text-xs text-espresso outline-none focus:border-cocoa/60";
const labelCls = "block text-[11px] font-semibold text-espresso/75";

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function isSafeHttpOrRelative(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith("/")) return !trimmed.startsWith("//");
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

function normalizeAddress(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function AdminLocationsPage() {
  const { brand } = useBrandSettings();
  const { locations, dbMissing, upsertLocation, deleteLocation } = useBusinessLocations();
  const [editing, setEditing] = useState<BusinessLocationRecord | null>(null);
  const [newImageUrl, setNewImageUrl] = useState("");
  const [filter, setFilter] = useState<"all" | LocationVerificationStatus>("all");

  const counts = useMemo(() => {
    const verified = locations.filter((l) => l.verification_status === "verified" && l.is_active).length;
    const pending = locations.filter((l) => l.verification_status === "pending_verification").length;
    const serviceArea = locations.filter((l) => l.verification_status === "service_area_only").length;
    const rejected = locations.filter((l) => l.verification_status === "rejected").length;
    return { total: locations.length, verified, pending, serviceArea, rejected };
  }, [locations]);

  const filteredLocations = useMemo(() => {
    if (filter === "all") return locations;
    return locations.filter((l) => l.verification_status === filter);
  }, [locations, filter]);

  // Duplicate address/name detector to prevent misleading local doorway pages
  const duplicateWarning = useMemo(() => {
    if (!editing) return null;
    const targetAddr = normalizeAddress(editing.verified_address);
    const targetSlug = slugify(editing.slug || editing.name);
    for (const loc of locations) {
      if (loc.id === editing.id) continue;
      if (targetSlug && slugify(loc.slug) === targetSlug) {
        return `Duplicate URL slug "${targetSlug}" is already used by "${loc.name}".`;
      }
      if (targetAddr && normalizeAddress(loc.verified_address) === targetAddr) {
        return `The street address matches "${loc.name}". Avoid creating duplicate branch pages for the same physical office.`;
      }
    }
    return null;
  }, [editing, locations]);

  const schemaPreview = useMemo(() => {
    if (!editing || editing.verification_status !== "verified" || !editing.verified_address.trim()) {
      return null;
    }
    return buildLocalBusinessSchema({
      slug: slugify(editing.slug || editing.name) || "location",
      name: editing.name,
      verifiedAddress: editing.verified_address,
      city: editing.city,
      province: editing.province,
      country: editing.country,
      postalCode: editing.postal_code,
      latitude: editing.latitude,
      longitude: editing.longitude,
      phone: editing.phone,
      email: editing.email,
      googleMapsUrl: editing.google_maps_url,
      googleBusinessProfileUrl: editing.google_business_profile_url,
      businessHours: editing.business_hours,
      description: editing.description,
      images: editing.images,
      availableServices: editing.available_services,
    });
  }, [editing]);

  function startNew() {
    setNewImageUrl("");
    setEditing({
      id: `loc-${Date.now()}`,
      slug: "",
      name: "",
      verified_address: "",
      city: "",
      province: "",
      country: "Pakistan",
      postal_code: "",
      latitude: null,
      longitude: null,
      phone: "",
      email: "",
      business_hours: "",
      google_maps_url: "",
      description: "",
      available_services: [],
      images: [],
      google_business_profile_url: "",
      verification_status: "pending_verification",
      is_active: false,
      seo_title: "",
      meta_description: "",
      canonical_url: "",
      schema_json: {},
    });
  }

  function toggleService(title: string) {
    if (!editing) return;
    const exists = editing.available_services.includes(title);
    setEditing({
      ...editing,
      available_services: exists
        ? editing.available_services.filter((s) => s !== title)
        : [...editing.available_services, title],
    });
  }

  function addImage() {
    if (!editing) return;
    const trimmed = newImageUrl.trim();
    if (!trimmed) return;
    if (!isSafeHttpOrRelative(trimmed)) {
      toast.error("Image URL must start with https://, http://, or /.");
      return;
    }
    if (!editing.images.includes(trimmed)) {
      setEditing({ ...editing, images: [...editing.images, trimmed] });
    }
    setNewImageUrl("");
  }

  function removeImage(url: string) {
    if (!editing) return;
    setEditing({ ...editing, images: editing.images.filter((i) => i !== url) });
  }

  async function saveEditing(e: React.FormEvent) {
    e.preventDefault();
    if (!editing || !editing.name.trim() || !editing.city.trim()) {
      toast.error("Location name and city are required.");
      return;
    }
    const slug = slugify(editing.slug || editing.name);
    if (!slug) {
      toast.error("A valid URL slug is required.");
      return;
    }
    if (locations.some((l) => l.id !== editing.id && slugify(l.slug) === slug)) {
      toast.error(`Slug "${slug}" already exists. Choose a unique slug.`);
      return;
    }
    if (editing.is_active && editing.verification_status !== "verified") {
      toast.error("Only verified operational branches can be published as active branch pages.");
      return;
    }
    if (editing.verification_status === "verified") {
      if (!editing.verified_address.trim()) {
        toast.error("Enter a complete verified street address before marking Verified.");
        return;
      }
      if (!editing.description.trim() || editing.description.trim().length < 40) {
        toast.error("Add a unique location description (at least 40 characters) before publishing to prevent thin local pages.");
        return;
      }
    }
    if (editing.latitude !== null && (editing.latitude < -90 || editing.latitude > 90)) {
      toast.error("Latitude must be between -90 and 90.");
      return;
    }
    if (editing.longitude !== null && (editing.longitude < -180 || editing.longitude > 180)) {
      toast.error("Longitude must be between -180 and 180.");
      return;
    }
    if (!isSafeHttpOrRelative(editing.google_maps_url) || !isSafeHttpOrRelative(editing.google_business_profile_url) || !isSafeHttpOrRelative(editing.canonical_url)) {
      toast.error("Maps, Google Business Profile, and Canonical URLs must be valid https:// or http:// links.");
      return;
    }

    const finalCanonical = editing.canonical_url.trim() || buildAbsoluteUrl(`/locations/${slug}`);
    const computedSchema =
      editing.verification_status === "verified" && editing.verified_address.trim()
        ? buildLocalBusinessSchema({
            slug,
            name: editing.name,
            verifiedAddress: editing.verified_address,
            city: editing.city,
            province: editing.province,
            country: editing.country,
            postalCode: editing.postal_code,
            latitude: editing.latitude,
            longitude: editing.longitude,
            phone: editing.phone,
            email: editing.email,
            googleMapsUrl: editing.google_maps_url,
            googleBusinessProfileUrl: editing.google_business_profile_url,
            businessHours: editing.business_hours,
            description: editing.description,
            images: editing.images,
            availableServices: editing.available_services,
          }) ?? {}
        : {};

    const res = await upsertLocation({
      ...editing,
      slug,
      canonical_url: finalCanonical,
      schema_json: computedSchema,
      is_active: editing.verification_status === "verified" ? editing.is_active : false,
    });
    if (res.savedToDb) {
      toast.success("Location saved to database.");
    } else {
      toast.warning("Saved locally. Run supabase/seo-enterprise-setup.sql to persist across devices.");
    }
    setEditing(null);
  }

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-espresso/10 pb-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-espresso">
            Location Manager
          </h1>
          <p className="mt-1 text-xs text-foreground/65">
            All 4 initial Pakistan records start as <strong>Pending Verification</strong>. Only verified operational locations with unique descriptions and real street addresses publish to <code className="font-mono">/locations</code>, XML sitemaps, and <code className="font-mono">LocalBusiness</code> schema.
          </p>
        </div>
        <button
          type="button"
          onClick={startNew}
          className="inline-flex items-center gap-1.5 rounded-lg bg-espresso px-3.5 py-2 text-xs font-semibold text-white hover:bg-cocoa transition-colors"
        >
          <Plus className="h-3.5 w-3.5" /> Add Location
        </button>
      </div>

      {/* Summary metrics */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Total Records", value: counts.total },
          { label: "Verified & Published", value: counts.verified },
          { label: "Pending Verification", value: counts.pending },
          { label: "Service Areas Only", value: counts.serviceArea },
        ].map((stat) => (
          <div key={stat.label} className="rounded-xl border border-espresso/10 bg-white/65 px-4 py-3 backdrop-blur-md">
            <p className="text-[11px] font-semibold text-foreground/60">{stat.label}</p>
            <p className="mt-1 font-display text-2xl font-extrabold text-espresso">{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Phase 15: NAP Consistency & Local SEO Readiness */}
      <section className="rounded-2xl border border-espresso/10 bg-white/75 p-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-sm font-bold text-espresso">
            NAP Consistency &amp; Local SEO Readiness
          </h2>
          <span className="text-[11px] font-semibold text-foreground/60">
            Brand vs Verified Locations
          </span>
        </div>
        <div className="grid gap-2.5 text-xs sm:grid-cols-3">
          <div className="rounded-xl border border-espresso/10 bg-white/85 px-3 py-2.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-foreground/55">Brand Name</p>
            <p className="mt-0.5 font-semibold text-espresso">{brand.brand_name || "Not set"}</p>
          </div>
          <div className="rounded-xl border border-espresso/10 bg-white/85 px-3 py-2.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-foreground/55">Official Phone</p>
            <p className={`mt-0.5 font-semibold ${brand.business_phone ? "text-emerald-700" : "text-amber-700"}`}>
              {brand.business_phone || "Empty (set in Brand Settings)"}
            </p>
          </div>
          <div className="rounded-xl border border-espresso/10 bg-white/85 px-3 py-2.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-foreground/55">Primary Address</p>
            <p className={`mt-0.5 font-semibold ${brand.primary_address ? "text-emerald-700" : "text-amber-700"}`}>
              {brand.primary_address || "Empty (no fake HQ published)"}
            </p>
          </div>
        </div>
        {counts.pending > 0 && (
          <p className="text-[11px] text-amber-800">
            {counts.pending} pending record(s) are strictly excluded from XML sitemaps, public office cards, and LocalBusiness schema until verified with a real street address.
          </p>
        )}
      </section>

      {/* Filter bar */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            ["all", "All"],
            ["pending_verification", "Pending"],
            ["verified", "Verified"],
            ["service_area_only", "Service Area"],
            ["rejected", "Rejected"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              filter === key
                ? "bg-espresso text-white"
                : "border border-espresso/15 bg-white/70 text-espresso hover:bg-espresso/5"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {dbMissing && (
        <div className="rounded-xl border border-amber-300/80 bg-amber-50/90 px-4 py-3 text-xs text-amber-900">
          Run <code className="font-mono font-semibold">supabase/seo-enterprise-setup.sql</code> in Supabase SQL Editor to store verified locations in PostgreSQL.
        </div>
      )}

      {/* Location cards */}
      <div className="grid gap-4 md:grid-cols-2">
        {filteredLocations.map((loc) => {
          const isPublished = loc.verification_status === "verified" && loc.is_active && Boolean(loc.verified_address?.trim());
          return (
            <div key={loc.id} className="rounded-2xl border border-espresso/10 bg-white/70 p-5 backdrop-blur-md space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider">
                    {isPublished ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Verified &amp; Published
                      </span>
                    ) : loc.verification_status === "service_area_only" ? (
                      <span className="inline-flex items-center gap-1 text-sky-700">
                        <Globe2 className="h-3.5 w-3.5" /> Service Area Only
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-amber-700">
                        <ShieldAlert className="h-3.5 w-3.5" /> {loc.verification_status.replace(/_/g, " ")}
                      </span>
                    )}
                  </div>
                  <h2 className="mt-1 font-display text-base font-bold text-espresso">{loc.name}</h2>
                  <p className="text-xs text-foreground/60">
                    {loc.verified_address ? `${loc.verified_address}, ` : ""}{loc.city}
                    {loc.province ? `, ${loc.province}` : ""}, {loc.country}
                  </p>
                  <p className="mt-1 font-mono text-[10px] text-foreground/50">/locations/{loc.slug}</p>
                </div>
                <MapPin className="h-4 w-4 shrink-0 text-primary" />
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setNewImageUrl("");
                    setEditing({ ...loc, available_services: loc.available_services || [], images: loc.images || [] });
                  }}
                  className="rounded-lg border border-espresso/15 bg-white px-3 py-1.5 text-xs font-semibold text-espresso hover:bg-espresso/5"
                >
                  Edit / Verify
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void deleteLocation(loc.id);
                    if (editing?.id === loc.id) setEditing(null);
                    toast.success("Location removed.");
                  }}
                  className="rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                  aria-label={`Remove ${loc.name}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Editor drawer */}
      {editing && (
        <form onSubmit={saveEditing} className="rounded-2xl border border-espresso/15 bg-white/90 p-5 shadow-md space-y-5">
          <div className="flex items-center justify-between border-b border-espresso/10 pb-2.5">
            <div>
              <h3 className="font-display text-base font-bold text-espresso">
                {editing.name || "New Location Record"}
              </h3>
              <p className="text-[11px] text-foreground/55">
                Canonical preview: <span className="font-mono">{buildAbsoluteUrl(`/locations/${slugify(editing.slug || editing.name) || "slug"}`)}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="text-xs font-semibold text-foreground/60 hover:text-espresso"
            >
              Cancel
            </button>
          </div>

          {duplicateWarning && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{duplicateWarning}</span>
            </div>
          )}

          {/* Core & Verification */}
          <div className="grid gap-3 md:grid-cols-3">
            <div>
              <label className={labelCls}>Location Name *</label>
              <input
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                className={inputCls}
                required
              />
            </div>
            <div>
              <label className={labelCls}>URL Slug</label>
              <input
                value={editing.slug}
                onChange={(e) => setEditing({ ...editing, slug: slugify(e.target.value) })}
                placeholder={slugify(editing.name) || "auto-generated"}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Verification Status</label>
              <select
                value={editing.verification_status}
                onChange={(e) => {
                  const status = e.target.value as LocationVerificationStatus;
                  setEditing({
                    ...editing,
                    verification_status: status,
                    is_active: status === "verified" ? editing.is_active : false,
                  });
                }}
                className={inputCls}
              >
                <option value="pending_verification">Pending Verification</option>
                <option value="verified">Verified Official Branch</option>
                <option value="service_area_only">Service Area Only (Not a Branch)</option>
                <option value="rejected">Not Active / Rejected</option>
              </select>
            </div>
          </div>

          {/* Address & Geo */}
          <div className="grid gap-3 md:grid-cols-3">
            <div className="md:col-span-2">
              <label className={labelCls}>Complete Verified Street Address</label>
              <input
                value={editing.verified_address}
                onChange={(e) => setEditing({ ...editing, verified_address: e.target.value })}
                className={inputCls}
                placeholder="Required before marking Verified"
              />
            </div>
            <div>
              <label className={labelCls}>Postal Code</label>
              <input
                value={editing.postal_code}
                onChange={(e) => setEditing({ ...editing, postal_code: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>City *</label>
              <input
                value={editing.city}
                onChange={(e) => setEditing({ ...editing, city: e.target.value })}
                className={inputCls}
                required
              />
            </div>
            <div>
              <label className={labelCls}>Province / Region</label>
              <input
                value={editing.province}
                onChange={(e) => setEditing({ ...editing, province: e.target.value })}
                className={inputCls}
                placeholder="Punjab / ICT"
              />
            </div>
            <div>
              <label className={labelCls}>Country</label>
              <input
                value={editing.country}
                onChange={(e) => setEditing({ ...editing, country: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Latitude (Optional)</label>
              <input
                type="number"
                step="any"
                value={editing.latitude ?? ""}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    latitude: e.target.value === "" ? null : Number(e.target.value),
                  })
                }
                className={inputCls}
                placeholder="e.g. 33.7077"
              />
            </div>
            <div>
              <label className={labelCls}>Longitude (Optional)</label>
              <input
                type="number"
                step="any"
                value={editing.longitude ?? ""}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    longitude: e.target.value === "" ? null : Number(e.target.value),
                  })
                }
                className={inputCls}
                placeholder="e.g. 73.0498"
              />
            </div>
            <div>
              <label className={labelCls}>Business Hours</label>
              <input
                value={editing.business_hours}
                onChange={(e) => setEditing({ ...editing, business_hours: e.target.value })}
                className={inputCls}
                placeholder="Mon–Fri 09:00–18:00 PKT"
              />
            </div>
          </div>

          {/* Contact & Maps */}
          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <label className={labelCls}>Branch Phone (Optional)</label>
              <input
                value={editing.phone}
                onChange={(e) => setEditing({ ...editing, phone: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Branch Email (Optional)</label>
              <input
                type="email"
                value={editing.email}
                onChange={(e) => setEditing({ ...editing, email: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Google Maps URL</label>
              <input
                value={editing.google_maps_url}
                onChange={(e) => setEditing({ ...editing, google_maps_url: e.target.value })}
                className={inputCls}
                placeholder="https://maps.google.com/..."
              />
            </div>
            <div>
              <label className={labelCls}>Google Business Profile URL</label>
              <input
                value={editing.google_business_profile_url}
                onChange={(e) =>
                  setEditing({ ...editing, google_business_profile_url: e.target.value })
                }
                className={inputCls}
                placeholder="https://g.page/..."
              />
            </div>
          </div>

          {/* Unique description & services */}
          <div>
            <label className={labelCls}>
              Unique Location Description (Required 40+ chars for Verified pages)
            </label>
            <textarea
              rows={3}
              value={editing.description}
              onChange={(e) => setEditing({ ...editing, description: e.target.value })}
              className={inputCls}
              placeholder="Describe the real services and team presence at this location..."
            />
          </div>

          <div>
            <p className={labelCls}>Available Services at This Location</p>
            <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {services.map((srv) => {
                const checked = editing.available_services.includes(srv.title);
                return (
                  <label
                    key={srv.slug}
                    className="flex cursor-pointer items-center gap-2 rounded-lg border border-espresso/10 bg-white/75 px-3 py-1.5 text-xs text-espresso"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleService(srv.title)}
                    />
                    <span className="truncate">{srv.title}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Images */}
          <div>
            <label className={labelCls}>Location Images (URLs)</label>
            <div className="mt-1 flex gap-2">
              <input
                value={newImageUrl}
                onChange={(e) => setNewImageUrl(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addImage();
                  }
                }}
                placeholder="https://... or /portfolio/..."
                className="w-full rounded-lg border border-espresso/15 bg-white/85 px-3 py-1.5 text-xs text-espresso outline-none focus:border-cocoa/60"
              />
              <button
                type="button"
                onClick={addImage}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-espresso/15 bg-white px-3 py-1.5 text-xs font-semibold text-espresso hover:bg-espresso/5"
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </button>
            </div>
            {editing.images.length > 0 && (
              <div className="mt-2 grid gap-2 sm:grid-cols-3">
                {editing.images.map((url) => (
                  <div
                    key={url}
                    className="flex items-center justify-between gap-2 rounded-lg border border-espresso/10 bg-white p-2"
                  >
                    <img src={url} alt={editing.name} className="h-9 w-9 shrink-0 rounded object-cover" />
                    <span className="min-w-0 flex-1 truncate font-mono text-[10px] text-espresso/70">{url}</span>
                    <button
                      type="button"
                      onClick={() => removeImage(url)}
                      className="rounded p-1 text-red-600 hover:bg-red-50"
                      aria-label="Remove location image"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* SEO Overrides */}
          <div className="grid gap-3 border-t border-espresso/10 pt-4 md:grid-cols-2">
            <div>
              <label className={labelCls}>SEO Title</label>
              <input
                value={editing.seo_title}
                onChange={(e) => setEditing({ ...editing, seo_title: e.target.value })}
                className={inputCls}
                placeholder={`AYMO — ${editing.name || "Location"}`}
              />
            </div>
            <div>
              <label className={labelCls}>Canonical URL Override</label>
              <input
                value={editing.canonical_url}
                onChange={(e) => setEditing({ ...editing, canonical_url: e.target.value })}
                className={inputCls}
                placeholder={buildAbsoluteUrl(`/locations/${slugify(editing.slug || editing.name) || "slug"}`)}
              />
            </div>
            <div className="md:col-span-2">
              <label className={labelCls}>Meta Description</label>
              <textarea
                rows={2}
                value={editing.meta_description}
                onChange={(e) => setEditing({ ...editing, meta_description: e.target.value })}
                className={inputCls}
                placeholder="Unique meta description for this verified branch..."
              />
            </div>
          </div>

          {/* Live LocalBusiness JSON-LD preview */}
          {schemaPreview && (
            <div className="space-y-2 border-t border-espresso/10 pt-4">
              <div className="flex items-center gap-2 text-xs font-bold text-espresso">
                <Code2 className="h-3.5 w-3.5 text-cocoa" /> Live LocalBusiness JSON-LD Preview
              </div>
              <pre className="overflow-x-auto rounded-xl bg-espresso p-3 font-mono text-[11px] leading-relaxed text-violet-100">
                {JSON.stringify(schemaPreview, null, 2)}
              </pre>
            </div>
          )}

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-espresso">
            <input
              type="checkbox"
              checked={editing.is_active}
              disabled={editing.verification_status !== "verified"}
              onChange={(e) => setEditing({ ...editing, is_active: e.target.checked })}
            />
            Publish publicly on /locations &amp; XML sitemap (requires Verified status + street address + 40+ char description)
          </label>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="rounded-lg border border-espresso/15 bg-white px-4 py-2 text-xs font-semibold text-espresso hover:bg-espresso/5"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-espresso px-4 py-2 text-xs font-semibold text-white hover:bg-cocoa"
            >
              <Save className="h-3.5 w-3.5" /> Save Location
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
