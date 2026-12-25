-- Migration: Complete team_members schema for minimal /team & /directors cards
-- and full dedicated /directors/[slug] profile pages managed from /admin/team.
-- Safe to run multiple times (idempotent).

ALTER TABLE public.team_members
  ADD COLUMN IF NOT EXISTS slug text,
  ADD COLUMN IF NOT EXISTS department text DEFAULT 'Engineering'::text,
  ADD COLUMN IF NOT EXISTS long_bio text DEFAULT ''::text,
  ADD COLUMN IF NOT EXISTS location text DEFAULT ''::text,
  ADD COLUMN IF NOT EXISTS experience text DEFAULT ''::text,
  ADD COLUMN IF NOT EXISTS expertise text[] DEFAULT '{}'::text[] NOT NULL,
  ADD COLUMN IF NOT EXISTS achievements text[] DEFAULT '{}'::text[] NOT NULL,
  ADD COLUMN IF NOT EXISTS personal_message text DEFAULT ''::text,
  ADD COLUMN IF NOT EXISTS phone text,
  ADD COLUMN IF NOT EXISTS is_director boolean NOT NULL DEFAULT false;

-- Unique index on non-null slugs for clean /directors/[slug] lookups
CREATE UNIQUE INDEX IF NOT EXISTS team_members_slug_unique_idx
  ON public.team_members (slug)
  WHERE slug IS NOT NULL AND slug <> '';

-- Auto-populate missing slugs from existing member names
UPDATE public.team_members
SET slug = trim(both '-' from regexp_replace(lower(name), '[^a-z0-9]+', '-', 'g'))
WHERE (slug IS NULL OR slug = '') AND name IS NOT NULL AND name <> '';

-- Mark director-level rows
UPDATE public.team_members
SET is_director = true, department = COALESCE(NULLIF(department, ''), 'Leadership')
WHERE role_title ILIKE '%director%'
   OR role_title ILIKE '%founder%'
   OR role_title ILIKE '%ceo%';

-- Ensure public (anon) reads can fetch all profile fields for published members
GRANT SELECT (
  id, name, slug, role_title, department, bio, long_bio, photo_url,
  location, experience, expertise, achievements, personal_message,
  email, phone, linkedin_url, twitter_url, is_director, published, sort_order
) ON public.team_members TO anon;

-- Seed default directors if table has no matching rows yet
INSERT INTO public.team_members (
  name, slug, role_title, department, bio, long_bio, photo_url,
  location, experience, expertise, achievements, personal_message,
  email, phone, is_director, published, sort_order
)
SELECT
  'Moez Rehman',
  'moez-rehman',
  'Founder & Managing Director',
  'Leadership',
  'Leads growth strategy, full-stack systems architecture, and revenue-focused campaigns across the UK, Pakistan, and Gulf markets.',
  'Moez architects high-converting revenue systems for ambitious businesses — from commercial acquisition funnel design to technical cloud infrastructure. Having engineered digital revenue for property developers, high-volume e-commerce brands, and B2B enterprises across the UK, Pakistan, and the Gulf, he brings rigorous strategic clarity that turns ad spend into verified, paying customers.',
  '/moez-rehman.jpg',
  'London (GMT) / Islamabad (PKT)',
  '8+ Years Growth & Systems Architecture',
  ARRAY[
    'Growth Architecture & Funnel Strategy',
    'Technical Product Direction & Architecture',
    'Commercial Client Revenue Systems',
    'Paid Media Strategy & ROAS Accountability',
    'UK, Pakistan & International Market Expansion'
  ],
  ARRAY[
    'Scaled multi-market acquisition funnels across UK, UAE, and Pakistan',
    'Led end-to-end delivery of custom CRM, ERP, and client portal systems',
    'Advised founders on turning ad spend into verified pipeline growth'
  ],
  'I started AYMO DIGITAL because I was tired of watching smart business owners burn substantial budgets on conventional agencies who optimize for billable hours, not client revenue. Every system we build, every campaign we deploy has one primary mission: delivering qualified buyers and real operational leverage into your business.',
  'info@aymo.digital',
  '+923173712950',
  true,
  true,
  1
WHERE NOT EXISTS (
  SELECT 1 FROM public.team_members WHERE slug = 'moez-rehman'
);

INSERT INTO public.team_members (
  name, slug, role_title, department, bio, long_bio, photo_url,
  location, experience, expertise, achievements, personal_message,
  email, phone, is_director, published, sort_order
)
SELECT
  'Malaika Jahangir',
  'malaika-jahangir',
  'Co-Founder & Creative Director',
  'Leadership',
  'Directs brand identity, visual production, and conversion-focused UI/UX so every digital experience turns attention into action.',
  'Malaika leads brand identity, creative direction, and high-conversion UI/UX at AYMO DIGITAL. She combines cinema-grade visual aesthetics with deep consumer psychology — crafting digital interfaces and brand experiences that don''t just look world-class, but are engineered to guide visitors smoothly from initial attention to confirmed commercial action.',
  '/malaika-jahangir.jpg',
  'Islamabad (PKT) / London (GMT)',
  '7+ Years Brand & Conversion UI/UX',
  ARRAY[
    'Brand Identity & Creative Direction',
    'UI/UX Design & Conversion Architecture',
    'Visual Production, Motion & Video Standards',
    'Client Presentation & Pitch Design Systems',
    'Design Operations & Component Libraries'
  ],
  ARRAY[
    'Built cohesive brand systems and design libraries for global clients',
    'Spearheaded conversion-first web and mobile interface redesigns',
    'Directed high-performing ad creative and visual storytelling standards'
  ],
  'Great design isn''t surface decoration — it is the fastest, clearest path between a customer''s problem and your commercial solution. We obsess over every typography choice, every micro-interaction, and every call-to-action placement because that is what turns an ordinary website into a predictable revenue engine.',
  'info@aymo.digital',
  '+923173712950',
  true,
  true,
  2
WHERE NOT EXISTS (
  SELECT 1 FROM public.team_members WHERE slug = 'malaika-jahangir'
);
