import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Check, Code2, Loader2, Plus, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  DEFAULT_BRAND_SETTINGS,
  useBrandSettings,
  type BrandSettingsRecord,
} from "@/lib/seo-store";
import { buildOrganizationSchema } from "@/lib/schema-engine";

export const Route = createFileRoute("/_authenticated/admin/seo/brand")({
  component: AdminBrandSettingsPage,
});

const inputCls =
  "mt-1.5 w-full rounded-lg border border-espresso/15 bg-white/85 px-3 py-2 text-sm text-espresso outline-none focus:border-cocoa/60";
const labelCls = "block text-xs font-semibold text-espresso/80";

const DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

function AdminBrandSettingsPage() {
  const { brand, dbMissing, save } = useBrandSettings();
  const [form, setForm] = useState<BrandSettingsRecord>(DEFAULT_BRAND_SETTINGS);
  const [newImageUrl, setNewImageUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setForm(brand);
  }, [brand]);

  const orgMeta = useMemo(() => form.organization_schema ?? {}, [form.organization_schema]);

  function patchMeta(key: string, value: string) {
    setForm((prev) => ({
      ...prev,
      organization_schema: { ...(prev.organization_schema ?? {}), [key]: value },
    }));
  }

  function addCompanyImage() {
    const trimmed = newImageUrl.trim();
    if (!trimmed) return;
    if (form.company_images.includes(trimmed)) {
      setNewImageUrl("");
      return;
    }
    setForm((prev) => ({ ...prev, company_images: [...prev.company_images, trimmed] }));
    setNewImageUrl("");
  }

  function removeCompanyImage(url: string) {
    setForm((prev) => ({
      ...prev,
      company_images: prev.company_images.filter((img) => img !== url),
    }));
  }

  const orgSchemaPreview = useMemo(() => {
    return buildOrganizationSchema({
      brandName: form.brand_name,
      tagline: form.brand_tagline,
      description: form.brand_description,
      logoUrl: form.brand_logo,
      websiteUrl: form.website_url,
      email: form.business_email,
      phone: form.business_phone,
      secondaryPhone: String(orgMeta["secondary_phone"] ?? ""),
      primaryAddress: form.primary_address,
      founderName: String(orgMeta["founder_name"] ?? "Moez Rehman"),
      founderTitle: String(orgMeta["founder_title"] ?? "Founder & Managing Director"),
      socialProfiles: Object.values(form.social_profiles ?? {}),
      experience: form.business_experience,
    });
  }, [form, orgMeta]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    const res = await save(form);
    setSaving(false);
    setSaved(true);
    if (res.savedToDb) {
      toast.success("Brand Settings saved and synced live across the site.");
    } else {
      toast.warning(
        "Updated live in this browser preview. Run supabase/seo-enterprise-setup.sql to persist across all visitors and devices.",
      );
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 pb-12">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-espresso/10 pb-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-espresso">
            Centralized Brand Settings
          </h1>
          <p className="mt-1 text-xs text-foreground/65">
            Single source of truth for AYMO&apos;s identity, contacts, leadership, hours, colors, social profiles, and Organization schema. Every public page reads from here dynamically — empty fields stay hidden until entered.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 rounded-lg bg-espresso px-4 py-2 text-xs font-semibold text-white hover:bg-cocoa transition-colors disabled:opacity-60"
        >
          {saving ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : saved ? (
            <Check className="h-3.5 w-3.5" />
          ) : (
            <Save className="h-3.5 w-3.5" />
          )}
          {saving ? "Saving…" : "Save Brand Settings"}
        </button>
      </div>

      {dbMissing && (
        <div className="rounded-xl border border-amber-300/80 bg-amber-50/90 px-4 py-3 text-xs text-amber-900">
          Database table <code className="font-mono font-semibold">public.brand_settings</code> is not created yet. Run <code className="font-mono font-semibold">supabase/seo-enterprise-setup.sql</code> in Supabase SQL Editor for global persistence.
        </div>
      )}

      {/* 1. Core Identity */}
      <section className="rounded-2xl border border-espresso/10 bg-white/65 p-5 backdrop-blur-md space-y-4">
        <h2 className="font-display text-base font-bold text-espresso border-b border-espresso/10 pb-2">
          Core Identity &amp; Brand Logo
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className={labelCls}>Brand Name</label>
            <input
              value={form.brand_name}
              onChange={(e) => setForm({ ...form, brand_name: e.target.value })}
              className={inputCls}
              placeholder="AYMO"
            />
          </div>
          <div>
            <label className={labelCls}>Business Experience</label>
            <input
              value={form.business_experience}
              onChange={(e) => setForm({ ...form, business_experience: e.target.value })}
              className={inputCls}
              placeholder="3 years"
            />
          </div>
          <div>
            <label className={labelCls}>Brand Logo URL</label>
            <input
              value={form.brand_logo}
              onChange={(e) => setForm({ ...form, brand_logo: e.target.value })}
              className={inputCls}
              placeholder="/aymo-logo.png"
            />
          </div>
          <div className="flex items-end gap-3">
            <div className="flex h-11 items-center justify-center rounded-lg border border-espresso/10 bg-white px-4">
              <img
                src={form.brand_logo || "/aymo-logo.png"}
                alt="Logo light preview"
                className="h-7 w-auto object-contain"
              />
            </div>
            <div className="flex h-11 items-center justify-center rounded-lg border border-espresso/10 bg-espresso px-4">
              <img
                src={form.brand_logo || "/aymo-logo.png"}
                alt="Logo dark preview"
                className="h-7 w-auto object-contain"
              />
            </div>
          </div>
          <div>
            <label className={labelCls}>Tagline</label>
            <input
              value={form.brand_tagline}
              onChange={(e) => setForm({ ...form, brand_tagline: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Website URL (Canonical Origin)</label>
            <input
              value={form.website_url}
              onChange={(e) => setForm({ ...form, website_url: e.target.value })}
              className={inputCls}
              placeholder="https://aymo.digital"
            />
          </div>
          <div className="md:col-span-2">
            <label className={labelCls}>Brand Description</label>
            <textarea
              rows={2}
              value={form.brand_description}
              onChange={(e) => setForm({ ...form, brand_description: e.target.value })}
              className={inputCls}
            />
          </div>
          <div className="md:col-span-2">
            <label className={labelCls}>Brand History</label>
            <textarea
              rows={3}
              value={form.brand_history}
              onChange={(e) => setForm({ ...form, brand_history: e.target.value })}
              className={inputCls}
              placeholder="Enter verified founding story and milestones..."
            />
          </div>
        </div>
      </section>

      {/* 2. Leadership Roles */}
      <section className="rounded-2xl border border-espresso/10 bg-white/65 p-5 backdrop-blur-md space-y-4">
        <div className="border-b border-espresso/10 pb-2">
          <h2 className="font-display text-base font-bold text-espresso">
            Leadership Structure
          </h2>
          <p className="text-[11px] text-foreground/60 mt-0.5">
            Moez Rehman is recorded as Founder, and Malaika Jahangir as Partner. Used accurately in structured data and site copy.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className={labelCls}>Founder Name</label>
            <input
              value={String(orgMeta["founder_name"] ?? "Moez Rehman")}
              onChange={(e) => patchMeta("founder_name", e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Founder Role / Title</label>
            <input
              value={String(orgMeta["founder_title"] ?? "Founder & Managing Director")}
              onChange={(e) => patchMeta("founder_title", e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Partner Name</label>
            <input
              value={String(orgMeta["partner_name"] ?? "Malaika Jahangir")}
              onChange={(e) => patchMeta("partner_name", e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Partner Role / Title</label>
            <input
              value={String(orgMeta["partner_title"] ?? "Partner & Creative Director")}
              onChange={(e) => patchMeta("partner_title", e.target.value)}
              className={inputCls}
            />
          </div>
        </div>
      </section>

      {/* 3. Dynamic Contact Details */}
      <section className="rounded-2xl border border-espresso/10 bg-white/65 p-5 backdrop-blur-md space-y-4">
        <div className="border-b border-espresso/10 pb-2">
          <h2 className="font-display text-base font-bold text-espresso">
            Dynamic Contact Details (Empty Until Entered)
          </h2>
          <p className="text-[11px] text-foreground/60 mt-0.5">
            Updates appear immediately across Header, Footer, Contact, About, Services, Work, Legal pages, Mobile Bar, and JSON-LD schema. Blank fields are hidden automatically on the public site.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className={labelCls}>Primary Business Email</label>
            <input
              type="email"
              value={form.business_email}
              onChange={(e) => setForm({ ...form, business_email: e.target.value })}
              className={inputCls}
              placeholder="Leave blank until ready"
            />
          </div>
          <div>
            <label className={labelCls}>Support Email (Optional)</label>
            <input
              type="email"
              value={String(orgMeta["support_email"] ?? "")}
              onChange={(e) => patchMeta("support_email", e.target.value)}
              className={inputCls}
              placeholder="Leave blank until ready"
            />
          </div>
          <div>
            <label className={labelCls}>Billing Email (Optional)</label>
            <input
              type="email"
              value={String(orgMeta["billing_email"] ?? "")}
              onChange={(e) => patchMeta("billing_email", e.target.value)}
              className={inputCls}
              placeholder="Leave blank until ready"
            />
          </div>
          <div>
            <label className={labelCls}>Primary Business Phone</label>
            <input
              value={form.business_phone}
              onChange={(e) => setForm({ ...form, business_phone: e.target.value })}
              className={inputCls}
              placeholder="Include country code when verified"
            />
          </div>
          <div>
            <label className={labelCls}>Secondary / International Phone (Optional)</label>
            <input
              value={String(orgMeta["secondary_phone"] ?? "")}
              onChange={(e) => patchMeta("secondary_phone", e.target.value)}
              className={inputCls}
              placeholder="Optional second desk number"
            />
          </div>
          <div>
            <label className={labelCls}>WhatsApp Number</label>
            <input
              value={form.whatsapp_number}
              onChange={(e) => setForm({ ...form, whatsapp_number: e.target.value })}
              className={inputCls}
              placeholder="Digits with country code"
            />
          </div>
          <div className="md:col-span-2">
            <label className={labelCls}>Default WhatsApp Greeting Message</label>
            <input
              value={String(orgMeta["whatsapp_message"] ?? "")}
              onChange={(e) => patchMeta("whatsapp_message", e.target.value)}
              className={inputCls}
              placeholder="Hi AYMO, I would like to discuss my business growth."
            />
          </div>
          <div>
            <label className={labelCls}>Primary Verified Address</label>
            <input
              value={form.primary_address}
              onChange={(e) => setForm({ ...form, primary_address: e.target.value })}
              className={inputCls}
              placeholder="Enter only once street address is verified"
            />
          </div>
          <div>
            <label className={labelCls}>Footer Locations Summary</label>
            <input
              value={String(orgMeta["locations_summary"] ?? "")}
              onChange={(e) => patchMeta("locations_summary", e.target.value)}
              className={inputCls}
              placeholder="Shown in footer copyright line when entered"
            />
          </div>
        </div>
      </section>

      {/* 4. Business Hours */}
      <section className="rounded-2xl border border-espresso/10 bg-white/65 p-5 backdrop-blur-md space-y-4">
        <h2 className="font-display text-base font-bold text-espresso border-b border-espresso/10 pb-2">
          Business Hours
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {DAYS.map((day) => (
            <div key={day}>
              <label className={labelCls}>{day}</label>
              <input
                value={form.business_hours[day] ?? ""}
                onChange={(e) =>
                  setForm({
                    ...form,
                    business_hours: { ...form.business_hours, [day]: e.target.value },
                  })
                }
                className={inputCls}
                placeholder="e.g. 09:00–18:00 PKT or Closed"
              />
            </div>
          ))}
        </div>
      </section>

      {/* 5. Brand Colors & Company Images */}
      <section className="rounded-2xl border border-espresso/10 bg-white/65 p-5 backdrop-blur-md space-y-4">
        <h2 className="font-display text-base font-bold text-espresso border-b border-espresso/10 pb-2">
          Brand Colors &amp; Company Images
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {(["primary", "espresso", "cocoa", "copper"] as const).map((token) => (
            <div key={token}>
              <label className={`${labelCls} capitalize`}>{token} Color</label>
              <div className="mt-1.5 flex items-center gap-2">
                <input
                  type="color"
                  value={form.brand_colors[token] || "#7c3aed"}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      brand_colors: { ...form.brand_colors, [token]: e.target.value },
                    })
                  }
                  className="h-9 w-12 cursor-pointer rounded border border-espresso/15 bg-white p-0.5"
                />
                <input
                  value={form.brand_colors[token] || ""}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      brand_colors: { ...form.brand_colors, [token]: e.target.value },
                    })
                  }
                  className="w-full rounded-lg border border-espresso/15 bg-white/85 px-2.5 py-1.5 font-mono text-xs text-espresso outline-none focus:border-cocoa/60"
                />
              </div>
            </div>
          ))}
        </div>

        <div className="pt-2">
          <label className={labelCls}>Company Images (URLs)</label>
          <div className="mt-1.5 flex gap-2">
            <input
              value={newImageUrl}
              onChange={(e) => setNewImageUrl(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addCompanyImage();
                }
              }}
              placeholder="https://... or /portfolio/..."
              className="w-full rounded-lg border border-espresso/15 bg-white/85 px-3 py-2 text-sm text-espresso outline-none focus:border-cocoa/60"
            />
            <button
              type="button"
              onClick={addCompanyImage}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-espresso/20 bg-white px-3 py-2 text-xs font-semibold text-espresso hover:bg-espresso/5"
            >
              <Plus className="h-3.5 w-3.5" /> Add
            </button>
          </div>
          {form.company_images.length > 0 && (
            <div className="mt-3 grid gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {form.company_images.map((url) => (
                <div
                  key={url}
                  className="flex items-center justify-between gap-2 rounded-lg border border-espresso/10 bg-white/80 p-2"
                >
                  <img
                    src={url}
                    alt="Company asset"
                    className="h-10 w-10 shrink-0 rounded object-cover"
                  />
                  <span className="min-w-0 flex-1 truncate font-mono text-[10px] text-espresso/70">
                    {url}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeCompanyImage(url)}
                    className="rounded p-1 text-red-600 hover:bg-red-50"
                    aria-label="Remove image"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 6. Default SEO & Social Profiles */}
      <section className="rounded-2xl border border-espresso/10 bg-white/65 p-5 backdrop-blur-md space-y-4">
        <h2 className="font-display text-base font-bold text-espresso border-b border-espresso/10 pb-2">
          Default SEO Metadata &amp; Social Profiles
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className={labelCls}>Default SEO Title</label>
            <input
              value={form.default_seo_title}
              onChange={(e) => setForm({ ...form, default_seo_title: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Default Social Share Image (OG)</label>
            <input
              value={form.default_og_image}
              onChange={(e) => setForm({ ...form, default_og_image: e.target.value })}
              className={inputCls}
            />
          </div>
          <div className="md:col-span-2">
            <label className={labelCls}>Default SEO Description</label>
            <textarea
              rows={2}
              value={form.default_seo_description}
              onChange={(e) => setForm({ ...form, default_seo_description: e.target.value })}
              className={inputCls}
            />
          </div>
          {(["linkedin", "instagram", "facebook", "twitter", "youtube", "tiktok"] as const).map(
            (net) => (
              <div key={net}>
                <label className={`${labelCls} capitalize`}>{net}</label>
                <input
                  value={form.social_profiles[net] ?? ""}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      social_profiles: { ...form.social_profiles, [net]: e.target.value },
                    })
                  }
                  className={inputCls}
                  placeholder={`https://${net}.com/...`}
                />
              </div>
            ),
          )}
        </div>
      </section>

      {/* 7. Live Organization Schema Preview */}
      <section className="rounded-2xl border border-espresso/10 bg-white/65 p-5 backdrop-blur-md space-y-3">
        <div className="flex items-center gap-2 border-b border-espresso/10 pb-2">
          <Code2 className="h-4 w-4 text-cocoa" />
          <h2 className="font-display text-base font-bold text-espresso">
            Live Organization JSON-LD Preview
          </h2>
        </div>
        <p className="text-[11px] text-foreground/60">
          Empty contact fields, unverified addresses, and blank social profiles are omitted automatically so search engines never receive fabricated data.
        </p>
        <pre className="overflow-x-auto rounded-xl bg-espresso p-4 font-mono text-[11px] leading-relaxed text-violet-100">
          {JSON.stringify(orgSchemaPreview, null, 2)}
        </pre>
      </section>
    </form>
  );
}
