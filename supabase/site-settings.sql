-- =============================================================================
-- AYMO DIGITAL — LIVE WEBSITE & HOME PAGE SETTINGS (/supabase/site-settings.sql)
-- Run ONCE in Supabase Dashboard -> SQL Editor -> New query.
-- Safe & idempotent: creates public.site_settings and seeds default row.
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.site_settings (
  id text PRIMARY KEY,
  brand_name text NOT NULL DEFAULT 'AYMO',
  brand_highlight text NOT NULL DEFAULT 'DIGITAL',
  logo_url text NOT NULL DEFAULT '/aymo-logo.png',
  announcement_enabled boolean NOT NULL DEFAULT true,
  announcement_text text NOT NULL DEFAULT 'WE HELP BUSINESSES GROW: Practical digital solutions to attract customers, increase sales & automate operations',
  nav_cta_label text NOT NULL DEFAULT 'Let''s Talk',
  nav_cta_url text NOT NULL DEFAULT '/contact',
  whatsapp_number text NOT NULL DEFAULT '923173712950',
  whatsapp_message text NOT NULL DEFAULT 'Hi Aymo Digital, I would like to discuss my business growth.',
  phone_primary text NOT NULL DEFAULT '+92 317 3712950',
  phone_secondary text NOT NULL DEFAULT '+44 7717 229638',
  email text NOT NULL DEFAULT 'info@aymo.digital',
  locations text NOT NULL DEFAULT 'London, UK • Islamabad / Karachi, Pakistan',
  hero_eyebrow text NOT NULL DEFAULT 'Growth, backed by insight',
  hero_headline text NOT NULL DEFAULT 'Grow your business with',
  hero_brand_highlight text NOT NULL DEFAULT 'Aymo Digital',
  hero_typewriter_words text[] NOT NULL DEFAULT ARRAY['advanced marketing', 'smarter strategy', 'creative growth'],
  hero_description text NOT NULL DEFAULT 'Clear strategy, memorable creative and advanced marketing that turns attention into sustainable growth.',
  hero_primary_cta_label text NOT NULL DEFAULT 'Explore services',
  hero_primary_cta_url text NOT NULL DEFAULT '/services',
  hero_secondary_cta_label text NOT NULL DEFAULT 'View our work',
  hero_secondary_cta_url text NOT NULL DEFAULT '/work',
  footer_tagline text NOT NULL DEFAULT 'AYMO DIGITAL is a digital engineering and business growth partner. We help businesses attract more customers, generate qualified enquiries, increase sales, and operate more efficiently with practical digital solutions.',
  social_links jsonb NOT NULL DEFAULT '{"instagram":"","linkedin":"","facebook":"","youtube":"","twitter":"","tiktok":""}'::jsonb,
  custom_links jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.site_settings TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.site_settings TO authenticated;
GRANT ALL ON public.site_settings TO service_role;

ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read site settings" ON public.site_settings;
CREATE POLICY "Public read site settings" ON public.site_settings
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Admins manage site settings" ON public.site_settings;
CREATE POLICY "Admins manage site settings" ON public.site_settings
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

INSERT INTO public.site_settings (id)
VALUES ('default')
ON CONFLICT (id) DO NOTHING;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.site_settings;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
  END IF;
END $$;

SELECT 'OK: site_settings ready' AS status;
