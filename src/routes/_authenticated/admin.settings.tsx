import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  Check,
  ExternalLink,
  Loader2,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/legacy-client";
import { useAdminSecurity } from "@/components/admin/AdminSecurityProvider";
import {
  DEFAULT_SITE_SETTINGS,
  reloadSiteSettings,
  saveSiteSettings,
  useSiteSettings,
  type CustomSiteLink,
  type SiteSettings,
} from "@/lib/site-settings";

export const Route = createFileRoute("/_authenticated/admin/settings")({
  component: AdminSiteSettingsPage,
});

const inputCls =
  "mt-1.5 w-full rounded-lg border border-espresso/15 bg-white/85 px-3 py-2 text-sm text-espresso outline-none focus:border-cocoa/60 transition-colors";
const labelCls = "block text-xs font-semibold text-espresso/80";

function AdminSiteSettingsPage() {
  const { requestStepUp } = useAdminSecurity();
  const { settings, dbTableMissing, dbErrorMessage } = useSiteSettings();
  const [form, setForm] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [typewriterText, setTypewriterText] = useState(
    DEFAULT_SITE_SETTINGS.hero_typewriter_words.join(", "),
  );
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);

  useEffect(() => {
    setForm(settings);
    setTypewriterText(settings.hero_typewriter_words.join(", "));
  }, [settings]);

  async function handleLogoUpload(file: File | undefined) {
    if (!file) return;
    setUploadingLogo(true);
    try {
      const ext = file.name.split(".").pop()?.toLowerCase() || "png";
      const path = `branding/logo-${Date.now()}.${ext}`;
      const { error } = await supabase.storage.from("media").upload(path, file, {
        cacheControl: "3600",
        upsert: true,
      });
      if (error) {
        toast.error(`Upload failed: ${error.message}. You can paste a direct image URL instead.`);
        return;
      }
      const { data } = supabase.storage.from("media").getPublicUrl(path);
      if (data?.publicUrl) {
        setForm((prev) => ({ ...prev, logo_url: data.publicUrl }));
        toast.success("Logo uploaded! Click Save Changes to publish.");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not upload logo.");
    } finally {
      setUploadingLogo(false);
    }
  }

  function addCustomLink() {
    const newItem: CustomSiteLink = {
      id: `lnk-${Date.now()}`,
      label: "",
      url: "/",
      placement: "navbar",
    };
    setForm((prev) => ({ ...prev, custom_links: [...prev.custom_links, newItem] }));
  }

  function updateCustomLink(id: string, patch: Partial<CustomSiteLink>) {
    setForm((prev) => ({
      ...prev,
      custom_links: prev.custom_links.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }));
  }

  function removeCustomLink(id: string) {
    setForm((prev) => ({
      ...prev,
      custom_links: prev.custom_links.filter((item) => item.id !== id),
    }));
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const ok = await requestStepUp({
      action: "site_settings",
      title: "Verify Site Settings Change",
      description:
        "Changing global logo, WhatsApp, CTA links, or homepage settings requires Dual-2FA verification.",
    });
    if (!ok) return;

    setSaving(true);
    setSavedFlag(false);

    const payload: SiteSettings = {
      ...form,
      hero_typewriter_words: typewriterText
        .split(",")
        .map((w) => w.trim())
        .filter(Boolean),
      custom_links: form.custom_links.filter((l) => l.label.trim() && l.url.trim()),
    };

    const res = await saveSiteSettings(payload);
    setSaving(false);

    if (res.savedToDb) {
      setSavedFlag(true);
      toast.success("Saved! Your homepage, navbar, and footer updated live.");
    } else {
      setSavedFlag(true);
      toast.warning(
        `Applied live in this browser. Run supabase/site-settings.sql in Supabase SQL Editor to persist for all visitors.`,
      );
    }
  }

  async function handleReset() {
    const ok = await requestStepUp({
      action: "site_settings",
      title: "Verify Site Settings Reset",
      description: "Resetting all global site settings requires Dual-2FA verification.",
    });
    if (!ok) return;

    setForm(DEFAULT_SITE_SETTINGS);
    setTypewriterText(DEFAULT_SITE_SETTINGS.hero_typewriter_words.join(", "));
    await saveSiteSettings(DEFAULT_SITE_SETTINGS);
    toast.success("Reset to default AYMO DIGITAL settings.");
  }

  return (
    <form onSubmit={handleSave} className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-espresso/10 pb-4">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-bold tracking-tight text-espresso">
            Home &amp; Site Settings
          </h1>
          <p className="mt-1 text-xs text-foreground/65">
            Update your logo, WhatsApp number, navbar CTA, hero copy, social profiles, and custom links — changes appear instantly on your live site.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-espresso/15 bg-white/75 px-3 py-2 text-xs font-semibold text-espresso hover:bg-white transition-colors"
          >
            Preview Site <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-espresso/15 bg-white/75 px-3 py-2 text-xs font-semibold text-foreground/75 hover:text-espresso transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-lg bg-espresso px-4 py-2 text-xs font-semibold text-white hover:bg-cocoa transition-colors disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : savedFlag ? (
              <Check className="h-3.5 w-3.5" />
            ) : (
              <Save className="h-3.5 w-3.5" />
            )}
            {saving ? "Saving…" : "Save Changes"}
          </button>
        </div>
      </div>

      {(dbTableMissing || dbErrorMessage) && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300/80 bg-amber-50/90 px-4 py-3 text-xs text-amber-900">
          <div className="min-w-0 flex-1">
            {dbTableMissing ? (
              <>
                <code className="font-mono font-semibold">public.site_settings</code> is not visible in
                Supabase schema cache yet. Run{" "}
                <code className="font-mono font-semibold">supabase/aymo.sql</code> once in Supabase SQL Editor
                (it reloads the schema cache automatically).
                {dbErrorMessage ? <span className="block mt-1 opacity-80">Details: {dbErrorMessage}</span> : null}
              </>
            ) : (
              <>
                <strong>Site settings could not reach Supabase:</strong> {dbErrorMessage}. Changes still preview
                locally in this browser.
              </>
            )}
          </div>
          <button
            type="button"
            onClick={() => void reloadSiteSettings()}
            className="shrink-0 rounded-lg border border-amber-400/70 bg-white px-3 py-1.5 text-[11px] font-semibold text-amber-950 hover:bg-amber-100"
          >
            Recheck DB
          </button>
        </div>
      )}

      {/* 1. Branding & Logo */}
      <section className="rounded-2xl border border-espresso/10 bg-white/65 p-5 backdrop-blur-md space-y-4">
        <div className="border-b border-espresso/10 pb-2.5">
          <h2 className="font-display text-base font-bold text-espresso">01. Branding &amp; Logo</h2>
          <p className="text-xs text-foreground/60">Use a transparent PNG logo so it looks crisp on both the transparent hero and scrolled glass capsule.</p>
        </div>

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
            <label className={labelCls}>Brand Highlight Word</label>
            <input
              value={form.brand_highlight}
              onChange={(e) => setForm({ ...form, brand_highlight: e.target.value })}
              className={inputCls}
              placeholder="DIGITAL"
            />
          </div>
          <div className="md:col-span-2">
            <label className={labelCls}>Logo URL or Upload</label>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <input
                value={form.logo_url}
                onChange={(e) => setForm({ ...form, logo_url: e.target.value })}
                className="min-w-[220px] flex-1 rounded-lg border border-espresso/15 bg-white/85 px-3 py-2 text-sm text-espresso outline-none focus:border-cocoa/60"
                placeholder="/aymo-logo.png"
              />
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-espresso/15 bg-white px-3.5 py-2 text-xs font-semibold text-espresso hover:bg-espresso/5 transition-colors">
                {uploadingLogo ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                Upload Logo
                <input
                  type="file"
                  accept="image/png,image/webp,image/svg+xml,image/jpeg"
                  className="hidden"
                  onChange={(e) => handleLogoUpload(e.target.files?.[0])}
                />
              </label>
            </div>
            <div className="mt-3 flex flex-wrap gap-3">
              <div className="flex items-center gap-2.5 rounded-xl border border-espresso/10 bg-[#f4f6fc] px-4 py-2.5">
                <img src={form.logo_url || "/aymo-logo.png"} alt="Logo preview light" className="h-10 w-auto object-contain" />
                <span className="text-xs text-foreground/60">Light / Glass preview</span>
              </div>
              <div className="flex items-center gap-2.5 rounded-xl border border-espresso/20 bg-espresso px-4 py-2.5">
                <img src={form.logo_url || "/aymo-logo.png"} alt="Logo preview dark" className="h-10 w-auto object-contain" />
                <span className="text-xs text-white/75">Dark preview</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Navbar, Announcement & Contact Details */}
      <section className="rounded-2xl border border-espresso/10 bg-white/65 p-5 backdrop-blur-md space-y-4">
        <div className="border-b border-espresso/10 pb-2.5">
          <h2 className="font-display text-base font-bold text-espresso">02. Navbar, WhatsApp &amp; Contact</h2>
          <p className="text-xs text-foreground/60">Controls the top announcement strip, WhatsApp icon link, navbar CTA button, and footer contact info.</p>
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-semibold text-espresso cursor-pointer">
          <input
            type="checkbox"
            checked={form.announcement_enabled}
            onChange={(e) => setForm({ ...form, announcement_enabled: e.target.checked })}
          />
          Show top announcement banner
        </label>

        <div>
          <label className={labelCls}>Announcement Banner Text</label>
          <input
            value={form.announcement_text}
            onChange={(e) => setForm({ ...form, announcement_text: e.target.value })}
            className={inputCls}
          />
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className={labelCls}>Navbar Button Label</label>
            <input
              value={form.nav_cta_label}
              onChange={(e) => setForm({ ...form, nav_cta_label: e.target.value })}
              className={inputCls}
              placeholder="Let's Talk"
            />
          </div>
          <div>
            <label className={labelCls}>Navbar Button Link</label>
            <input
              value={form.nav_cta_url}
              onChange={(e) => setForm({ ...form, nav_cta_url: e.target.value })}
              className={inputCls}
              placeholder="/contact"
            />
          </div>
          <div>
            <label className={labelCls}>WhatsApp Number (digits with country code)</label>
            <input
              value={form.whatsapp_number}
              onChange={(e) => setForm({ ...form, whatsapp_number: e.target.value })}
              className={inputCls}
              placeholder="923173712950"
            />
          </div>
          <div>
            <label className={labelCls}>Default WhatsApp Pre-filled Message</label>
            <input
              value={form.whatsapp_message}
              onChange={(e) => setForm({ ...form, whatsapp_message: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Primary Phone (PK)</label>
            <input
              value={form.phone_primary}
              onChange={(e) => setForm({ ...form, phone_primary: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Secondary Phone (UK)</label>
            <input
              value={form.phone_secondary}
              onChange={(e) => setForm({ ...form, phone_secondary: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Contact Email</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Locations Line</label>
            <input
              value={form.locations}
              onChange={(e) => setForm({ ...form, locations: e.target.value })}
              className={inputCls}
            />
          </div>
        </div>
      </section>

      {/* 3. Homepage Hero Section */}
      <section className="rounded-2xl border border-espresso/10 bg-white/65 p-5 backdrop-blur-md space-y-4">
        <div className="border-b border-espresso/10 pb-2.5">
          <h2 className="font-display text-base font-bold text-espresso">03. Homepage Hero Content</h2>
          <p className="text-xs text-foreground/60">Edit the first screen visitors see on your homepage.</p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className={labelCls}>Hero Eyebrow</label>
            <input
              value={form.hero_eyebrow}
              onChange={(e) => setForm({ ...form, hero_eyebrow: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Hero Brand Highlight</label>
            <input
              value={form.hero_brand_highlight}
              onChange={(e) => setForm({ ...form, hero_brand_highlight: e.target.value })}
              className={inputCls}
            />
          </div>
          <div className="md:col-span-2">
            <label className={labelCls}>Main Headline (before highlight)</label>
            <input
              value={form.hero_headline}
              onChange={(e) => setForm({ ...form, hero_headline: e.target.value })}
              className={inputCls}
            />
          </div>
          <div className="md:col-span-2">
            <label className={labelCls}>Rotating Typewriter Phrases (comma separated)</label>
            <input
              value={typewriterText}
              onChange={(e) => setTypewriterText(e.target.value)}
              className={inputCls}
              placeholder="advanced marketing, smarter strategy, creative growth"
            />
          </div>
          <div className="md:col-span-2">
            <label className={labelCls}>Hero Description</label>
            <textarea
              rows={2}
              value={form.hero_description}
              onChange={(e) => setForm({ ...form, hero_description: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Primary CTA Label</label>
            <input
              value={form.hero_primary_cta_label}
              onChange={(e) => setForm({ ...form, hero_primary_cta_label: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Primary CTA Link</label>
            <input
              value={form.hero_primary_cta_url}
              onChange={(e) => setForm({ ...form, hero_primary_cta_url: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Secondary CTA Label</label>
            <input
              value={form.hero_secondary_cta_label}
              onChange={(e) => setForm({ ...form, hero_secondary_cta_label: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Secondary CTA Link</label>
            <input
              value={form.hero_secondary_cta_url}
              onChange={(e) => setForm({ ...form, hero_secondary_cta_url: e.target.value })}
              className={inputCls}
            />
          </div>
        </div>
      </section>

      {/* 4. Social Links & Footer */}
      <section className="rounded-2xl border border-espresso/10 bg-white/65 p-5 backdrop-blur-md space-y-4">
        <div className="border-b border-espresso/10 pb-2.5">
          <h2 className="font-display text-base font-bold text-espresso">04. Social Links &amp; Footer Bio</h2>
          <p className="text-xs text-foreground/60">Any social URL you add will appear automatically in your website footer.</p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {(["instagram", "linkedin", "facebook", "youtube", "twitter", "tiktok"] as const).map((key) => (
            <div key={key}>
              <label className={`${labelCls} capitalize`}>{key}</label>
              <input
                value={form.social_links[key] ?? ""}
                onChange={(e) =>
                  setForm({
                    ...form,
                    social_links: { ...form.social_links, [key]: e.target.value },
                  })
                }
                className={inputCls}
                placeholder={`https://${key}.com/...`}
              />
            </div>
          ))}
        </div>

        <div>
          <label className={labelCls}>Footer Brand Description</label>
          <textarea
            rows={2}
            value={form.footer_tagline}
            onChange={(e) => setForm({ ...form, footer_tagline: e.target.value })}
            className={inputCls}
          />
        </div>
      </section>

      {/* 5. Custom Links (Navbar / Footer) */}
      <section className="rounded-2xl border border-espresso/10 bg-white/65 p-5 backdrop-blur-md space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-espresso/10 pb-2.5">
          <div>
            <h2 className="font-display text-base font-bold text-espresso">05. Custom Links</h2>
            <p className="text-xs text-foreground/60">Add any extra link (demo, PDF, pricing, portal, booking) to your navbar and/or footer.</p>
          </div>
          <button
            type="button"
            onClick={addCustomLink}
            className="inline-flex items-center gap-1.5 rounded-lg bg-espresso px-3 py-1.5 text-xs font-semibold text-white hover:bg-cocoa transition-colors"
          >
            <Plus className="h-3.5 w-3.5" /> Add Link
          </button>
        </div>

        {form.custom_links.length === 0 ? (
          <p className="text-xs text-foreground/55">No custom links added yet.</p>
        ) : (
          <div className="space-y-2.5">
            {form.custom_links.map((link) => (
              <div
                key={link.id}
                className="grid gap-2.5 rounded-xl border border-espresso/10 bg-white/75 p-3 sm:grid-cols-[1fr_1.4fr_130px_auto] sm:items-end"
              >
                <div>
                  <label className={labelCls}>Label</label>
                  <input
                    value={link.label}
                    onChange={(e) => updateCustomLink(link.id, { label: e.target.value })}
                    className={inputCls}
                    placeholder="e.g. Live Demo"
                  />
                </div>
                <div>
                  <label className={labelCls}>URL</label>
                  <input
                    value={link.url}
                    onChange={(e) => updateCustomLink(link.id, { url: e.target.value })}
                    className={inputCls}
                    placeholder="/work or https://..."
                  />
                </div>
                <div>
                  <label className={labelCls}>Show In</label>
                  <select
                    value={link.placement}
                    onChange={(e) =>
                      updateCustomLink(link.id, {
                        placement: e.target.value as CustomSiteLink["placement"],
                      })
                    }
                    className={inputCls}
                  >
                    <option value="navbar">Navbar</option>
                    <option value="footer">Footer</option>
                    <option value="both">Both</option>
                  </select>
                </div>
                <button
                  type="button"
                  onClick={() => removeCustomLink(link.id)}
                  aria-label="Remove link"
                  className="grid h-9 w-9 place-items-center rounded-lg border border-red-200 text-red-600 hover:bg-red-50 transition-colors"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </form>
  );
}
