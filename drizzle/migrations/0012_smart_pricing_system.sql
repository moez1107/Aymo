-- 0012_smart_pricing_system.sql
-- Normalized, database-driven smart pricing, package bundling, competitor research,
-- IP geolocation currency policy (PK = PKR, Non-PK = USDT), custom quotations,
-- and immutable pricing history audit trail.
--
-- All monetary amounts use NUMERIC(14,2) — never floating-point types.

CREATE TABLE IF NOT EXISTS public.pricing_categories (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.pricing_services (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  headline TEXT NOT NULL DEFAULT '',
  category_id TEXT REFERENCES public.pricing_categories(id) ON DELETE SET NULL,
  description TEXT NOT NULL DEFAULT '',
  benefits JSONB NOT NULL DEFAULT '[]'::jsonb,
  deliverables JSONB NOT NULL DEFAULT '[]'::jsonb,
  billing_model TEXT NOT NULL CHECK (billing_model IN ('one_time', 'monthly', 'hybrid')),
  turnaround TEXT NOT NULL DEFAULT '',
  target_audience TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL DEFAULT '',
  tech_requirements JSONB NOT NULL DEFAULT '[]'::jsonb,
  related_service_slugs JSONB NOT NULL DEFAULT '[]'::jsonb,
  faqs JSONB NOT NULL DEFAULT '[]'::jsonb,
  seo_title TEXT NOT NULL DEFAULT '',
  seo_description TEXT NOT NULL DEFAULT '',
  is_featured BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.pricing_service_tiers (
  id TEXT PRIMARY KEY,
  service_id TEXT NOT NULL REFERENCES public.pricing_services(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  tier_level TEXT NOT NULL CHECK (tier_level IN ('starter', 'standard', 'professional', 'premium', 'enterprise', 'custom')),
  description TEXT NOT NULL DEFAULT '',
  billing_frequency TEXT NOT NULL CHECK (billing_frequency IN ('one_time', 'monthly', 'quarterly', 'annual', 'custom')),
  delivery_timeline TEXT NOT NULL DEFAULT '',
  features JSONB NOT NULL DEFAULT '[]'::jsonb,
  deliverables JSONB NOT NULL DEFAULT '[]'::jsonb,
  -- Pakistan (PKR) — independently researched & stored
  pkr_currency TEXT NOT NULL DEFAULT 'PKR' CHECK (pkr_currency = 'PKR'),
  pkr_price NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (pkr_price >= 0),
  pkr_benchmark_price NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (pkr_benchmark_price >= 0),
  pkr_original_price NUMERIC(14,2),
  pkr_delivery_cost NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (pkr_delivery_cost >= 0),
  pkr_overhead_cost NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (pkr_overhead_cost >= 0),
  pkr_payment_fee_pct NUMERIC(5,2) NOT NULL DEFAULT 2.50 CHECK (pkr_payment_fee_pct >= 0 AND pkr_payment_fee_pct <= 25),
  pkr_min_price NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (pkr_min_price >= 0),
  -- International (USDT) — independently researched & stored (NOT frontend converted)
  usdt_currency TEXT NOT NULL DEFAULT 'USDT' CHECK (usdt_currency = 'USDT'),
  usdt_price NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (usdt_price >= 0),
  usdt_benchmark_price NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (usdt_benchmark_price >= 0),
  usdt_original_price NUMERIC(14,2),
  usdt_delivery_cost NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (usdt_delivery_cost >= 0),
  usdt_overhead_cost NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (usdt_overhead_cost >= 0),
  usdt_payment_fee_pct NUMERIC(5,2) NOT NULL DEFAULT 1.50 CHECK (usdt_payment_fee_pct >= 0 AND usdt_payment_fee_pct <= 25),
  usdt_min_price NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (usdt_min_price >= 0),
  -- Transparency & governance
  show_original_price BOOLEAN NOT NULL DEFAULT false,
  is_popular BOOLEAN NOT NULL DEFAULT false,
  is_custom_quote BOOLEAN NOT NULL DEFAULT false,
  is_starting_price BOOLEAN NOT NULL DEFAULT false,
  requires_approval BOOLEAN NOT NULL DEFAULT false,
  approval_notes TEXT NOT NULL DEFAULT '',
  price_visible BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.pricing_addons (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  billing_frequency TEXT NOT NULL CHECK (billing_frequency IN ('one_time', 'monthly', 'per_unit')),
  unit_label TEXT NOT NULL DEFAULT '',
  pkr_currency TEXT NOT NULL DEFAULT 'PKR' CHECK (pkr_currency = 'PKR'),
  pkr_price NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (pkr_price >= 0),
  pkr_delivery_cost NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (pkr_delivery_cost >= 0),
  usdt_currency TEXT NOT NULL DEFAULT 'USDT' CHECK (usdt_currency = 'USDT'),
  usdt_price NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (usdt_price >= 0),
  usdt_delivery_cost NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (usdt_delivery_cost >= 0),
  compatible_service_slugs JSONB NOT NULL DEFAULT '[]'::jsonb,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.pricing_packages (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  tier_level TEXT NOT NULL CHECK (tier_level IN ('starter', 'standard', 'professional', 'premium', 'enterprise', 'custom')),
  tagline TEXT NOT NULL DEFAULT '',
  ideal_customer TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  billing_frequency TEXT NOT NULL CHECK (billing_frequency IN ('one_time', 'monthly', 'hybrid', 'custom')),
  duration_label TEXT NOT NULL DEFAULT '',
  delivery_timeline TEXT NOT NULL DEFAULT '',
  support_period TEXT NOT NULL DEFAULT '',
  -- Linked service tier IDs (source of truth for mathematical individual value)
  included_tier_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  included_service_labels JSONB NOT NULL DEFAULT '[]'::jsonb,
  included_features JSONB NOT NULL DEFAULT '[]'::jsonb,
  excluded_features JSONB NOT NULL DEFAULT '[]'::jsonb,
  monthly_limits JSONB NOT NULL DEFAULT '[]'::jsonb,
  faqs JSONB NOT NULL DEFAULT '[]'::jsonb,
  -- Separate PKR & USDT bundle prices
  pkr_currency TEXT NOT NULL DEFAULT 'PKR' CHECK (pkr_currency = 'PKR'),
  pkr_price NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (pkr_price >= 0),
  pkr_original_reference_price NUMERIC(14,2),
  pkr_delivery_cost NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (pkr_delivery_cost >= 0),
  usdt_currency TEXT NOT NULL DEFAULT 'USDT' CHECK (usdt_currency = 'USDT'),
  usdt_price NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (usdt_price >= 0),
  usdt_original_reference_price NUMERIC(14,2),
  usdt_delivery_cost NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (usdt_delivery_cost >= 0),
  is_popular BOOLEAN NOT NULL DEFAULT false,
  is_custom_quote BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.pricing_discounts (
  id TEXT PRIMARY KEY,
  code TEXT UNIQUE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  discount_type TEXT NOT NULL CHECK (discount_type IN ('percentage', 'fixed')),
  value_pkr NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (value_pkr >= 0),
  value_usdt NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (value_usdt >= 0),
  scope TEXT NOT NULL CHECK (scope IN ('all', 'service', 'package', 'addon')),
  target_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  valid_from TIMESTAMPTZ,
  valid_until TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.pricing_competitor_records (
  id TEXT PRIMARY KEY,
  competitor_name TEXT NOT NULL,
  website_url TEXT NOT NULL,
  country TEXT NOT NULL,
  market TEXT NOT NULL CHECK (market IN ('PK', 'US', 'UK', 'UAE', 'GLOBAL')),
  service_slug TEXT NOT NULL,
  service_label TEXT NOT NULL,
  published_price NUMERIC(14,2),
  published_price_max NUMERIC(14,2),
  currency TEXT NOT NULL,
  billing_type TEXT NOT NULL CHECK (billing_type IN ('one_time', 'monthly', 'hourly', 'annual', 'custom')),
  price_classification TEXT NOT NULL CHECK (price_classification IN ('verified_published', 'starting_price', 'price_range', 'custom_quote', 'unavailable')),
  included_features TEXT NOT NULL DEFAULT '',
  source_url TEXT NOT NULL,
  researched_at DATE NOT NULL,
  last_verified_at DATE NOT NULL,
  research_notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.pricing_geolocation_settings (
  id TEXT PRIMARY KEY DEFAULT 'default',
  auto_detect_enabled BOOLEAN NOT NULL DEFAULT true,
  pakistan_country_code TEXT NOT NULL DEFAULT 'PK',
  pakistan_currency TEXT NOT NULL DEFAULT 'PKR' CHECK (pakistan_currency = 'PKR'),
  international_currency TEXT NOT NULL DEFAULT 'USDT' CHECK (international_currency = 'USDT'),
  fallback_currency TEXT NOT NULL DEFAULT 'USDT' CHECK (fallback_currency IN ('PKR', 'USDT')),
  fallback_notice TEXT NOT NULL DEFAULT 'Location could not be verified automatically. Showing international USDT pricing by default.',
  allow_admin_test_override BOOLEAN NOT NULL DEFAULT true,
  internal_fx_rate_pkr_per_usdt NUMERIC(12,4),
  internal_fx_source TEXT NOT NULL DEFAULT '',
  internal_fx_updated_at DATE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.pricing_history (
  id TEXT PRIMARY KEY,
  entity_type TEXT NOT NULL CHECK (entity_type IN ('tier', 'package', 'addon', 'discount', 'geo_settings', 'competitor')),
  entity_id TEXT NOT NULL,
  entity_name TEXT NOT NULL,
  currency TEXT,
  previous_value JSONB,
  new_value JSONB,
  reason TEXT NOT NULL DEFAULT '',
  approved_by TEXT NOT NULL DEFAULT 'admin',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.pricing_custom_quotes (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  company TEXT NOT NULL DEFAULT '',
  service_slug TEXT NOT NULL DEFAULT '',
  package_id TEXT NOT NULL DEFAULT '',
  selected_addon_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  budget_range TEXT NOT NULL DEFAULT '',
  timeline TEXT NOT NULL DEFAULT '',
  project_details TEXT NOT NULL DEFAULT '',
  currency TEXT NOT NULL CHECK (currency IN ('PKR', 'USDT')),
  country_code TEXT NOT NULL DEFAULT 'UNKNOWN',
  estimated_subtotal NUMERIC(14,2),
  admin_quote_total NUMERIC(14,2),
  admin_line_items JSONB NOT NULL DEFAULT '[]'::jsonb,
  admin_milestones JSONB NOT NULL DEFAULT '[]'::jsonb,
  admin_valid_until DATE,
  admin_notes TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'reviewing', 'quoted', 'accepted', 'declined')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Anonymized country-level counts only (never raw IP addresses).
CREATE TABLE IF NOT EXISTS public.pricing_geo_stats (
  country_code TEXT NOT NULL,
  currency_served TEXT NOT NULL CHECK (currency_served IN ('PKR', 'USDT')),
  stat_date DATE NOT NULL DEFAULT CURRENT_DATE,
  visit_count INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (country_code, currency_served, stat_date)
);

CREATE INDEX IF NOT EXISTS idx_pricing_tiers_service ON public.pricing_service_tiers(service_id);
CREATE INDEX IF NOT EXISTS idx_pricing_competitors_service ON public.pricing_competitor_records(service_slug);
CREATE INDEX IF NOT EXISTS idx_pricing_quotes_status ON public.pricing_custom_quotes(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_pricing_history_created ON public.pricing_history(created_at DESC);

-- Enable RLS across all pricing tables
ALTER TABLE public.pricing_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pricing_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pricing_service_tiers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pricing_addons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pricing_packages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pricing_discounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pricing_competitor_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pricing_geolocation_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pricing_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pricing_custom_quotes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pricing_geo_stats ENABLE ROW LEVEL SECURITY;

-- Public read policies (non-sensitive catalog only; cost/margin fields should be served via /api/pricing)
DROP POLICY IF EXISTS "public_read_pricing_categories" ON public.pricing_categories;
CREATE POLICY "public_read_pricing_categories" ON public.pricing_categories FOR SELECT USING (is_active = true);

DROP POLICY IF EXISTS "public_read_pricing_services" ON public.pricing_services;
CREATE POLICY "public_read_pricing_services" ON public.pricing_services FOR SELECT USING (is_active = true);

DROP POLICY IF EXISTS "public_read_pricing_addons" ON public.pricing_addons;
CREATE POLICY "public_read_pricing_addons" ON public.pricing_addons FOR SELECT USING (is_active = true);

DROP POLICY IF EXISTS "public_read_pricing_packages" ON public.pricing_packages;
CREATE POLICY "public_read_pricing_packages" ON public.pricing_packages FOR SELECT USING (is_active = true);

-- Only server service_role (via verified /api/pricing/admin and /api/pricing/quotes) writes or reads internal records.
