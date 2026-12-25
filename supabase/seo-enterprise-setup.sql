-- =============================================================================
-- AYMO — ENTERPRISE SEO, AEO, GEO & AI SEARCH DOMINANCE SCHEMA
-- File: /supabase/seo-enterprise-setup.sql
-- Safe & idempotent: Run once in Supabase SQL Editor -> New query.
-- Adapts cleanly to existing AYMO tables (site_settings, page_seo, seo_keywords).
-- =============================================================================

-- 1. Brand Settings (extends centralized brand info with 3-year history & SEO defaults)
CREATE TABLE IF NOT EXISTS public.brand_settings (
  id text PRIMARY KEY DEFAULT 'default',
  brand_name text NOT NULL DEFAULT 'AYMO',
  brand_logo text DEFAULT '/aymo-logo.png',
  brand_description text DEFAULT 'Digital engineering, marketing, and business automation partner helping businesses grow with measurable systems.',
  brand_tagline text DEFAULT 'Digital Engineering & Business Growth Company',
  brand_history text DEFAULT '',
  business_experience text NOT NULL DEFAULT '3 years',
  business_email text DEFAULT '',
  business_phone text DEFAULT '',
  whatsapp_number text DEFAULT '',
  website_url text NOT NULL DEFAULT 'https://aymo.digital',
  primary_address text DEFAULT '',
  social_profiles jsonb NOT NULL DEFAULT '{"linkedin":"","instagram":"","facebook":"","twitter":"","youtube":"","tiktok":""}'::jsonb,
  business_hours jsonb NOT NULL DEFAULT '{}'::jsonb,
  company_images jsonb NOT NULL DEFAULT '[]'::jsonb,
  brand_colors jsonb NOT NULL DEFAULT '{"primary":"#7c3aed","espresso":"#1e1b4b","cocoa":"#6b21a8","copper":"#9333ea"}'::jsonb,
  default_seo_title text NOT NULL DEFAULT 'AYMO — Digital Engineering & Business Growth Company',
  default_seo_description text NOT NULL DEFAULT 'Attract more customers, generate qualified enquiries, and automate operations with practical digital engineering and marketing.',
  default_og_image text DEFAULT '/aymo-logo.png',
  organization_schema jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2. Business Locations (verified gate prevents unverified branches from going live)
CREATE TABLE IF NOT EXISTS public.business_locations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  name text NOT NULL,
  verified_address text DEFAULT '',
  city text NOT NULL,
  province text DEFAULT '',
  country text NOT NULL DEFAULT 'Pakistan',
  postal_code text DEFAULT '',
  latitude numeric(9,6),
  longitude numeric(9,6),
  phone text DEFAULT '',
  email text DEFAULT '',
  business_hours text DEFAULT '',
  google_maps_url text DEFAULT '',
  description text DEFAULT '',
  available_services text[] NOT NULL DEFAULT '{}',
  images text[] NOT NULL DEFAULT '{}',
  google_business_profile_url text DEFAULT '',
  verification_status text NOT NULL DEFAULT 'pending_verification'
    CHECK (verification_status IN ('pending_verification', 'verified', 'service_area_only', 'rejected')),
  is_active boolean NOT NULL DEFAULT false,
  seo_title text DEFAULT '',
  meta_description text DEFAULT '',
  canonical_url text DEFAULT '',
  schema_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Seed the 4 requested Pakistan locations strictly as PENDING VERIFICATION (not active branches)
INSERT INTO public.business_locations (slug, name, city, province, country, verification_status, is_active, description)
VALUES
  ('blue-area-islamabad', 'Blue Area, Islamabad', 'Islamabad', 'Islamabad Capital Territory', 'Pakistan', 'pending_verification', false, 'Location record pending address and operational verification before public branch listing.'),
  ('moscow-plaza-sixth-road-rawalpindi', 'Moscow Plaza, Sixth Road, Rawalpindi', 'Rawalpindi', 'Punjab', 'Pakistan', 'pending_verification', false, 'Location record pending address and operational verification before public branch listing.'),
  ('techno-city-2-rawat', 'Techno City 2, Rawat', 'Rawat', 'Punjab', 'Pakistan', 'pending_verification', false, 'Location record pending address and operational verification before public branch listing.'),
  ('rawat-technology-hub', 'Rawat Technology Hub, Rawat', 'Rawat', 'Punjab', 'Pakistan', 'pending_verification', false, 'Location record pending address and operational verification before public branch listing.')
ON CONFLICT (slug) DO NOTHING;

-- 3. Enhanced SEO Metadata (extends page_seo without breaking existing CrudTable)
CREATE TABLE IF NOT EXISTS public.seo_metadata (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  path text UNIQUE NOT NULL,
  page_type text NOT NULL DEFAULT 'webpage',
  parent_path text DEFAULT '/',
  seo_title text DEFAULT '',
  meta_description text DEFAULT '',
  meta_robots text NOT NULL DEFAULT 'index, follow',
  canonical_url text DEFAULT '',
  primary_keyword text DEFAULT '',
  secondary_keywords text[] NOT NULL DEFAULT '{}',
  semantic_keywords text[] NOT NULL DEFAULT '{}',
  search_intent text DEFAULT 'commercial',
  short_tail_keywords text[] NOT NULL DEFAULT '{}',
  long_tail_keywords text[] NOT NULL DEFAULT '{}',
  og_title text DEFAULT '',
  og_description text DEFAULT '',
  og_image text DEFAULT '',
  og_image_width integer,
  og_image_height integer,
  twitter_card text NOT NULL DEFAULT 'summary_large_image',
  custom_schema_json jsonb,
  breadcrumbs_json jsonb,
  noindex boolean NOT NULL DEFAULT false,
  nofollow boolean NOT NULL DEFAULT false,
  author_name text DEFAULT '',
  content_language text NOT NULL DEFAULT 'en',
  last_content_update timestamptz DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 4. Rank History (only stores real provider measurements — never fabricated positions)
CREATE TABLE IF NOT EXISTS public.rank_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  keyword_id uuid REFERENCES public.seo_keywords(id) ON DELETE CASCADE,
  keyword text NOT NULL,
  search_engine text NOT NULL DEFAULT 'google',
  country text NOT NULL DEFAULT 'PK',
  city text DEFAULT '',
  device text NOT NULL DEFAULT 'mobile' CHECK (device IN ('mobile', 'desktop')),
  position numeric(6,2),
  previous_position numeric(6,2),
  ranking_url text DEFAULT '',
  data_provider text NOT NULL,
  checked_at timestamptz NOT NULL DEFAULT now()
);

-- 5. Search Console & Bing Webmaster Data (populated solely by real API syncs)
CREATE TABLE IF NOT EXISTS public.search_console_data (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_url text NOT NULL,
  date_start date NOT NULL,
  date_end date NOT NULL,
  page_url text DEFAULT '',
  query text DEFAULT '',
  clicks integer NOT NULL DEFAULT 0,
  impressions integer NOT NULL DEFAULT 0,
  ctr numeric(7,4) NOT NULL DEFAULT 0,
  avg_position numeric(6,2),
  device text DEFAULT '',
  country text DEFAULT '',
  synced_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.bing_data (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_url text NOT NULL,
  date_start date NOT NULL,
  date_end date NOT NULL,
  page_url text DEFAULT '',
  query text DEFAULT '',
  clicks integer NOT NULL DEFAULT 0,
  impressions integer NOT NULL DEFAULT 0,
  avg_position numeric(6,2),
  crawl_status text DEFAULT '',
  synced_at timestamptz NOT NULL DEFAULT now()
);

-- 6. Automated SEO Audits, Issues & Recommendations
CREATE TABLE IF NOT EXISTS public.seo_audits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  run_type text NOT NULL DEFAULT 'manual',
  health_score integer NOT NULL CHECK (health_score BETWEEN 0 AND 100),
  total_urls integer NOT NULL DEFAULT 0,
  critical_count integer NOT NULL DEFAULT 0,
  high_count integer NOT NULL DEFAULT 0,
  medium_count integer NOT NULL DEFAULT 0,
  low_count integer NOT NULL DEFAULT 0,
  summary jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.seo_issues (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  audit_id uuid REFERENCES public.seo_audits(id) ON DELETE CASCADE,
  issue_code text NOT NULL,
  severity text NOT NULL CHECK (severity IN ('critical', 'high', 'medium', 'low')),
  affected_url text NOT NULL,
  title text NOT NULL,
  explanation text NOT NULL,
  recommended_fix text NOT NULL,
  suggested_implementation text DEFAULT '',
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved', 'ignored')),
  detected_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz
);

CREATE TABLE IF NOT EXISTS public.seo_recommendations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  rec_key text UNIQUE NOT NULL,
  priority text NOT NULL CHECK (priority IN ('critical', 'high', 'medium', 'low')),
  category text NOT NULL,
  affected_url text NOT NULL,
  what_is_wrong text NOT NULL,
  why_it_matters text NOT NULL,
  recommended_action text NOT NULL,
  suggested_implementation text DEFAULT '',
  expected_benefit text DEFAULT '',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'done', 'dismissed')),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 7. Competitors, Backlinks, Redirects, Sitemap Records
CREATE TABLE IF NOT EXISTS public.competitors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  domain text UNIQUE NOT NULL,
  name text NOT NULL,
  market text DEFAULT 'Pakistan',
  notes text DEFAULT '',
  data_provider text DEFAULT '',
  last_checked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.backlinks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_url text NOT NULL,
  target_url text NOT NULL,
  referring_domain text NOT NULL,
  anchor_text text DEFAULT '',
  rel_type text DEFAULT 'dofollow',
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'lost', 'pending')),
  data_provider text DEFAULT '',
  first_seen_at timestamptz DEFAULT now(),
  last_checked_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.redirects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_path text UNIQUE NOT NULL,
  destination_url text NOT NULL,
  status_code integer NOT NULL DEFAULT 301 CHECK (status_code IN (301, 302, 410)),
  reason text DEFAULT '',
  is_active boolean NOT NULL DEFAULT true,
  hit_count integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.sitemap_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  url text UNIQUE NOT NULL,
  page_type text NOT NULL,
  changefreq text DEFAULT 'weekly',
  priority numeric(2,1) DEFAULT 0.7,
  include_in_sitemap boolean NOT NULL DEFAULT true,
  last_modified timestamptz DEFAULT now(),
  validation_status text NOT NULL DEFAULT 'valid'
);

-- 8. Integrations & Sync Logs (NEVER store secrets in public columns)
CREATE TABLE IF NOT EXISTS public.integrations (
  id text PRIMARY KEY,
  name text NOT NULL,
  provider text NOT NULL,
  status text NOT NULL DEFAULT 'disconnected' CHECK (status IN ('connected', 'disconnected', 'error', 'pending_setup')),
  property_url text DEFAULT '',
  last_synced_at timestamptz,
  last_error text DEFAULT '',
  config_public jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.integrations (id, name, provider, status, config_public)
VALUES
  ('google-search-console', 'Google Search Console', 'google', 'disconnected', '{"requiresEnv":["GOOGLE_CLIENT_ID","GOOGLE_CLIENT_SECRET","GOOGLE_REDIRECT_URI"]}'),
  ('bing-webmaster', 'Bing Webmaster Tools & IndexNow', 'bing', 'disconnected', '{"requiresEnv":["BING_WEBMASTER_API_KEY","INDEXNOW_KEY"]}'),
  ('serp-rank-tracker', 'SERP Rank Tracking Provider', 'serp_provider', 'disconnected', '{"requiresEnv":["SERP_PROVIDER_API_KEY"]}'),
  ('backlink-provider', 'Backlink & Authority Provider', 'backlink_provider', 'disconnected', '{"requiresEnv":["BACKLINK_PROVIDER_API_KEY"]}'),
  ('ai-visibility-provider', 'AI Citation / GEO Monitor', 'ai_visibility', 'disconnected', '{"requiresEnv":["AI_VISIBILITY_API_KEY"]}')
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.integration_sync_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  integration_id text REFERENCES public.integrations(id) ON DELETE CASCADE,
  status text NOT NULL CHECK (status IN ('success', 'error', 'skipped')),
  records_synced integer NOT NULL DEFAULT 0,
  message text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 9. Admin Audit Logs (track sensitive SEO/Brand/Location changes)
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  actor_email text DEFAULT '',
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id text DEFAULT '',
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Seed default brand row (unprovided contact fields remain empty intentionally)
INSERT INTO public.brand_settings (id, brand_name, business_experience)
VALUES ('default', 'AYMO', '3 years')
ON CONFLICT (id) DO NOTHING;

-- Grants & Row Level Security (admin-only writes, safe public reads only for public entities)
GRANT SELECT ON public.brand_settings, public.business_locations, public.seo_metadata, public.redirects, public.sitemap_records TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.brand_settings, public.business_locations, public.seo_metadata, public.redirects, public.sitemap_records TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.rank_history, public.search_console_data, public.bing_data, public.seo_audits, public.seo_issues, public.seo_recommendations, public.competitors, public.backlinks, public.integrations, public.integration_sync_logs, public.audit_logs TO authenticated;
GRANT ALL ON public.brand_settings, public.business_locations, public.seo_metadata, public.rank_history, public.search_console_data, public.bing_data, public.seo_audits, public.seo_issues, public.seo_recommendations, public.competitors, public.backlinks, public.redirects, public.sitemap_records, public.integrations, public.integration_sync_logs, public.audit_logs TO service_role;

ALTER TABLE public.brand_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seo_metadata ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rank_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.search_console_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bing_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seo_audits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seo_issues ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seo_recommendations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.competitors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.backlinks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.redirects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sitemap_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.integrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.integration_sync_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Public read strictly for safe non-sensitive public records
DROP POLICY IF EXISTS "Public read brand_settings" ON public.brand_settings;
CREATE POLICY "Public read brand_settings" ON public.brand_settings FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Public read verified locations" ON public.business_locations;
CREATE POLICY "Public read verified locations" ON public.business_locations FOR SELECT TO anon, authenticated
  USING (verification_status = 'verified' AND is_active = true);

DROP POLICY IF EXISTS "Public read seo_metadata" ON public.seo_metadata;
CREATE POLICY "Public read seo_metadata" ON public.seo_metadata FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Public read active redirects" ON public.redirects;
CREATE POLICY "Public read active redirects" ON public.redirects FOR SELECT TO anon, authenticated USING (is_active = true);

DROP POLICY IF EXISTS "Public read sitemap_records" ON public.sitemap_records;
CREATE POLICY "Public read sitemap_records" ON public.sitemap_records FOR SELECT TO anon, authenticated USING (include_in_sitemap = true);

-- Admin full access on every SEO table
DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'brand_settings', 'business_locations', 'seo_metadata', 'rank_history',
    'search_console_data', 'bing_data', 'seo_audits', 'seo_issues',
    'seo_recommendations', 'competitors', 'backlinks', 'redirects',
    'sitemap_records', 'integrations', 'integration_sync_logs', 'audit_logs'
  ] LOOP
    EXECUTE format('DROP POLICY IF EXISTS "Admins manage %I" ON public.%I', tbl, tbl);
    EXECUTE format(
      'CREATE POLICY "Admins manage %I" ON public.%I FOR ALL TO authenticated USING (public.has_role(auth.uid(), ''admin''::public.app_role)) WITH CHECK (public.has_role(auth.uid(), ''admin''::public.app_role))',
      tbl, tbl
    );
  END LOOP;
END $$;

SELECT 'OK: Enterprise SEO, AEO & GEO schema installed cleanly' AS status;
