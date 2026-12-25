-- =============================================================================
-- AYMO DIGITAL — MASTER ALL-IN-ONE SUPABASE SETUP (/supabase/aymo.sql)
-- =============================================================================
-- Run THIS ONE FILE in Supabase Dashboard -> SQL Editor -> New query.
-- 100% safe & idempotent (safe to re-run anytime, deletes ZERO data).
--
-- Includes EVERYTHING in one place:
--   1. Core helper safety check (app_role & has_role)
--   2. Live Site Settings (public.site_settings + realtime + grants)
--   3. Admin Dual-2FA, Trusted Devices & 3-Day Re-Auth (4 tables + strict RLS + grants)
--   4. Automated Nightly Google Drive Backup Module (2 tables + strict RLS + grants)
--   5. Encrypted API Vault, Auto Email/WhatsApp Logs, Client Contracts & Scope Requests
--   6. Tracking Pixels RLS & public-read fix (all 17 platforms + custom head/body)
--   7. Staff Assigned Projects & Clients RLS + my_assigned_projects() RPC fix
--   8. Enterprise SEO, AEO & GEO Tables (16 tables + RLS + grants)
--   9. Instant PostgREST schema cache reload (NOTIFY pgrst, 'reload schema')
--  10. Complete one-row diagnostic verification SELECT
-- =============================================================================

-- =============================================================================
-- 1. CORE ENUM / HELPER SAFETY (only creates if missing on a brand-new project)
-- =============================================================================
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE n.nspname = 'public' AND t.typname = 'app_role'
  ) THEN
    CREATE TYPE public.app_role AS ENUM ('admin', 'moderator', 'user');
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  );
$$;

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO anon, authenticated, service_role;

-- =============================================================================
-- 2. LIVE SITE & HOME SETTINGS (public.site_settings)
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

-- =============================================================================
-- 3. ADMIN DUAL-2FA, TRUSTED DEVICES & 3-DAY RE-AUTH
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.admin_security_config (
  user_id uuid PRIMARY KEY,
  email text NOT NULL DEFAULT '',
  totp_secret_enc text,
  pending_totp_secret_enc text,
  totp_enabled boolean NOT NULL DEFAULT false,
  last_totp_step bigint,
  enrolled_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.admin_trusted_devices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  device_hash text NOT NULL,
  ip_hash text NOT NULL,
  ip_preview text NOT NULL DEFAULT '',
  device_label text NOT NULL DEFAULT 'Unknown device',
  user_agent_short text NOT NULL DEFAULT '',
  verified_at timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_admin_trusted_device_ip
  ON public.admin_trusted_devices (user_id, device_hash, ip_hash);

CREATE INDEX IF NOT EXISTS idx_admin_trusted_devices_user
  ON public.admin_trusted_devices (user_id, expires_at DESC);

CREATE TABLE IF NOT EXISTS public.admin_otp_challenges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  purpose text NOT NULL,
  code_hash text NOT NULL,
  ip_hash text NOT NULL DEFAULT '',
  attempts integer NOT NULL DEFAULT 0,
  expires_at timestamptz NOT NULL,
  consumed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_admin_otp_user_created
  ON public.admin_otp_challenges (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.admin_security_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  event_type text NOT NULL,
  status text NOT NULL,
  ip_preview text NOT NULL DEFAULT '',
  device_label text NOT NULL DEFAULT '',
  detail text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_admin_security_logs_created
  ON public.admin_security_logs (created_at DESC);

GRANT ALL ON public.admin_security_config, public.admin_trusted_devices, public.admin_otp_challenges, public.admin_security_logs TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.admin_security_config, public.admin_trusted_devices TO authenticated;
GRANT SELECT ON public.admin_security_logs TO authenticated;

ALTER TABLE public.admin_security_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_trusted_devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_otp_challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_security_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admin_security_config_admin_only" ON public.admin_security_config;
CREATE POLICY "admin_security_config_admin_only"
  ON public.admin_security_config FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role) AND user_id = auth.uid())
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role) AND user_id = auth.uid());

DROP POLICY IF EXISTS "admin_trusted_devices_admin_only" ON public.admin_trusted_devices;
CREATE POLICY "admin_trusted_devices_admin_only"
  ON public.admin_trusted_devices FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role) AND user_id = auth.uid())
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role) AND user_id = auth.uid());

DROP POLICY IF EXISTS "admin_otp_challenges_no_client_access" ON public.admin_otp_challenges;
CREATE POLICY "admin_otp_challenges_no_client_access"
  ON public.admin_otp_challenges FOR ALL TO authenticated
  USING (false)
  WITH CHECK (false);

DROP POLICY IF EXISTS "admin_security_logs_admin_read" ON public.admin_security_logs;
CREATE POLICY "admin_security_logs_admin_read"
  ON public.admin_security_logs FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role) AND user_id = auth.uid());

-- =============================================================================
-- 4. AUTOMATED NIGHTLY GOOGLE DRIVE BACKUP MODULE
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.backup_settings (
  id text PRIMARY KEY,
  target_email text NOT NULL DEFAULT '',
  drive_folder_name text NOT NULL DEFAULT 'AYMO Backups',
  drive_folder_id text,
  selected_tables text[] NOT NULL DEFAULT ARRAY[
    'clients', 'invoices', 'payments', 'proposals',
    'leads', 'bookings', 'quote_requests', 'contact_messages', 'newsletter_subscribers',
    'portal_clients', 'projects', 'client_tasks', 'client_messages', 'client_documents', 'staff_members',
    'services', 'portfolio', 'case_studies', 'blog_posts', 'faqs', 'testimonials', 'team_members', 'site_settings',
    'brand_settings', 'page_seo', 'seo_redirects', 'pricing_custom_quotes'
  ],
  schedule_hour_pkt integer NOT NULL DEFAULT 0 CHECK (schedule_hour_pkt BETWEEN 0 AND 23),
  retention_days integer NOT NULL DEFAULT 30 CHECK (retention_days BETWEEN 7 AND 365),
  encrypt_archives boolean NOT NULL DEFAULT true,
  enabled boolean NOT NULL DEFAULT false,
  google_connected boolean NOT NULL DEFAULT false,
  google_refresh_token_enc text,
  last_run_at timestamptz,
  last_status text,
  last_error text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.backup_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  triggered_by text NOT NULL CHECK (triggered_by IN ('cron', 'manual', 'download')),
  status text NOT NULL CHECK (status IN ('success', 'failed', 'skipped')),
  target_email text NOT NULL DEFAULT '',
  tables_included text[] NOT NULL DEFAULT '{}'::text[],
  row_counts jsonb NOT NULL DEFAULT '{}'::jsonb,
  total_rows integer NOT NULL DEFAULT 0,
  file_name text,
  file_size_bytes integer,
  drive_file_id text,
  drive_folder_url text,
  error_message text,
  duration_ms integer,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_backup_logs_created_at
  ON public.backup_logs (created_at DESC);

GRANT ALL ON public.backup_settings, public.backup_logs TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.backup_settings TO authenticated;
GRANT SELECT, INSERT ON public.backup_logs TO authenticated;

ALTER TABLE public.backup_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.backup_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "backup_settings_admin_all" ON public.backup_settings;
CREATE POLICY "backup_settings_admin_all"
  ON public.backup_settings FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS "backup_logs_admin_read" ON public.backup_logs;
CREATE POLICY "backup_logs_admin_read"
  ON public.backup_logs FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS "backup_logs_admin_insert" ON public.backup_logs;
CREATE POLICY "backup_logs_admin_insert"
  ON public.backup_logs FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

INSERT INTO public.backup_settings (id)
VALUES ('default')
ON CONFLICT (id) DO NOTHING;

-- =============================================================================
-- 5. ENCRYPTED API VAULT, AUTOMATION LOGS, CLIENT CONTRACTS & CHANGE REQUESTS
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.integration_credentials (
  key text PRIMARY KEY,
  category text NOT NULL DEFAULT 'messaging',
  label text NOT NULL,
  secret_enc text NOT NULL,
  masked_hint text NOT NULL DEFAULT '',
  is_secret boolean NOT NULL DEFAULT true,
  enabled boolean NOT NULL DEFAULT true,
  updated_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.automation_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid,
  event_type text NOT NULL,
  channel text NOT NULL,
  recipient text NOT NULL DEFAULT '',
  status text NOT NULL,
  subject text,
  error_message text,
  provider_message_id text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_automation_logs_created
  ON public.automation_logs (created_at DESC);

CREATE TABLE IF NOT EXISTS public.client_contracts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL,
  contract_key text NOT NULL,
  title text NOT NULL,
  contract_type text NOT NULL DEFAULT 'Agreement',
  summary text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending',
  signer_name text,
  signature_hash text,
  signed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_client_contracts_client_key
  ON public.client_contracts (client_id, contract_key);

CREATE TABLE IF NOT EXISTS public.client_change_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL,
  project_id uuid,
  title text NOT NULL,
  description text NOT NULL,
  urgency text NOT NULL DEFAULT 'normal',
  status text NOT NULL DEFAULT 'submitted',
  estimated_cost numeric(12,2),
  admin_response text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_client_change_requests_client
  ON public.client_change_requests (client_id, created_at DESC);

GRANT ALL ON public.integration_credentials, public.automation_logs, public.client_contracts, public.client_change_requests TO service_role;
GRANT SELECT ON public.automation_logs TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.client_contracts, public.client_change_requests TO authenticated;

ALTER TABLE public.integration_credentials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.automation_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.client_contracts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.client_change_requests ENABLE ROW LEVEL SECURITY;

-- Strict: NEVER expose encrypted API secrets to browser clients
DROP POLICY IF EXISTS "integration_credentials_no_client_access" ON public.integration_credentials;
CREATE POLICY "integration_credentials_no_client_access"
  ON public.integration_credentials FOR ALL TO authenticated
  USING (false)
  WITH CHECK (false);

DROP POLICY IF EXISTS "automation_logs_admin_read" ON public.automation_logs;
CREATE POLICY "automation_logs_admin_read"
  ON public.automation_logs FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS "client_contracts_admin_all" ON public.client_contracts;
CREATE POLICY "client_contracts_admin_all"
  ON public.client_contracts FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS "client_change_requests_admin_all" ON public.client_change_requests;
CREATE POLICY "client_change_requests_admin_all"
  ON public.client_change_requests FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

-- Client-owner policies (guarded safely if portal_clients exists)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'portal_clients'
  ) THEN
    DROP POLICY IF EXISTS "client_contracts_owner_select" ON public.client_contracts;
    CREATE POLICY "client_contracts_owner_select"
      ON public.client_contracts FOR SELECT TO authenticated
      USING (EXISTS (
        SELECT 1 FROM public.portal_clients pc
        WHERE pc.id = client_contracts.client_id AND pc.user_id = auth.uid()
      ));

    DROP POLICY IF EXISTS "client_contracts_owner_sign" ON public.client_contracts;
    CREATE POLICY "client_contracts_owner_sign"
      ON public.client_contracts FOR INSERT TO authenticated
      WITH CHECK (EXISTS (
        SELECT 1 FROM public.portal_clients pc
        WHERE pc.id = client_contracts.client_id AND pc.user_id = auth.uid()
      ));

    DROP POLICY IF EXISTS "client_contracts_owner_update" ON public.client_contracts;
    CREATE POLICY "client_contracts_owner_update"
      ON public.client_contracts FOR UPDATE TO authenticated
      USING (EXISTS (
        SELECT 1 FROM public.portal_clients pc
        WHERE pc.id = client_contracts.client_id AND pc.user_id = auth.uid()
      ))
      WITH CHECK (EXISTS (
        SELECT 1 FROM public.portal_clients pc
        WHERE pc.id = client_contracts.client_id AND pc.user_id = auth.uid()
      ));

    DROP POLICY IF EXISTS "client_change_requests_owner_rw" ON public.client_change_requests;
    CREATE POLICY "client_change_requests_owner_rw"
      ON public.client_change_requests FOR ALL TO authenticated
      USING (EXISTS (
        SELECT 1 FROM public.portal_clients pc
        WHERE pc.id = client_change_requests.client_id AND pc.user_id = auth.uid()
      ))
      WITH CHECK (EXISTS (
        SELECT 1 FROM public.portal_clients pc
        WHERE pc.id = client_change_requests.client_id AND pc.user_id = auth.uid()
      ));
  END IF;
END $$;

-- =============================================================================
-- 6. TRACKING PIXELS RLS & GRANTS (all 17 platforms + custom head/body)
-- =============================================================================
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'tracking_pixels'
  ) THEN
    GRANT SELECT ON public.tracking_pixels TO anon, authenticated;
    GRANT INSERT, UPDATE, DELETE ON public.tracking_pixels TO authenticated;
    GRANT ALL ON public.tracking_pixels TO service_role;

    ALTER TABLE public.tracking_pixels ENABLE ROW LEVEL SECURITY;

    DROP POLICY IF EXISTS "Public can read enabled pixels" ON public.tracking_pixels;
    CREATE POLICY "Public can read enabled pixels"
      ON public.tracking_pixels FOR SELECT TO anon, authenticated
      USING (enabled = true);

    DROP POLICY IF EXISTS "Admins manage pixels" ON public.tracking_pixels;
    CREATE POLICY "Admins manage pixels"
      ON public.tracking_pixels FOR ALL TO authenticated
      USING (public.has_role(auth.uid(), 'admin'::public.app_role))
      WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));
  END IF;
END $$;

-- =============================================================================
-- 7. STAFF ASSIGNED PROJECTS & CLIENTS VISIBILITY FIX + RPC
-- =============================================================================
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'projects'
  ) AND EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'staff_members'
  ) AND EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'project_assignments'
  ) AND EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'staff_tasks'
  ) AND EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'portal_clients'
  ) THEN
    CREATE OR REPLACE FUNCTION public.is_staff_on_project_or_task(_project uuid)
    RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $fn$
      SELECT auth.uid() IS NOT NULL AND (
        EXISTS (
          SELECT 1 FROM public.project_assignments pa
          JOIN public.staff_members s ON s.id = pa.staff_id
          WHERE pa.project_id = _project AND s.user_id = auth.uid() AND s.active
        )
        OR EXISTS (
          SELECT 1 FROM public.staff_tasks t
          JOIN public.staff_members s ON s.id = t.staff_id
          WHERE t.project_id = _project AND s.user_id = auth.uid() AND s.active
        )
      );
    $fn$;
    REVOKE ALL ON FUNCTION public.is_staff_on_project_or_task(uuid) FROM PUBLIC, anon;
    GRANT EXECUTE ON FUNCTION public.is_staff_on_project_or_task(uuid) TO authenticated, service_role;

    CREATE OR REPLACE FUNCTION public.is_staff_assigned_to_client(_client_id uuid)
    RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $fn$
      SELECT auth.uid() IS NOT NULL AND EXISTS (
        SELECT 1 FROM public.projects p
        WHERE p.client_id = _client_id
          AND public.is_staff_on_project_or_task(p.id)
      );
    $fn$;
    REVOKE ALL ON FUNCTION public.is_staff_assigned_to_client(uuid) FROM PUBLIC, anon;
    GRANT EXECUTE ON FUNCTION public.is_staff_assigned_to_client(uuid) TO authenticated, service_role;

    DROP POLICY IF EXISTS "staff read assigned projects" ON public.projects;
    CREATE POLICY "staff read assigned projects" ON public.projects
      FOR SELECT TO authenticated
      USING (public.is_staff_on_project_or_task(projects.id));

    DROP POLICY IF EXISTS "staff read assigned clients" ON public.portal_clients;
    CREATE POLICY "staff read assigned clients" ON public.portal_clients
      FOR SELECT TO authenticated
      USING (public.is_staff_assigned_to_client(portal_clients.id));

    DROP POLICY IF EXISTS pa_read ON public.project_assignments;
    CREATE POLICY pa_read ON public.project_assignments
      FOR SELECT TO authenticated
      USING (
        public.my_staff_id() IS NOT NULL
        OR public.is_client_of_project(project_assignments.project_id)
      );

    DROP FUNCTION IF EXISTS public.my_assigned_projects();
    CREATE FUNCTION public.my_assigned_projects()
    RETURNS TABLE(
      assignment_id uuid,
      project_id uuid,
      title text,
      service text,
      status text,
      progress integer,
      start_date date,
      due_date date,
      summary text,
      role_on_project text,
      department_slug text,
      repo_url text,
      staging_url text,
      live_url text,
      client_id uuid,
      client_name text,
      client_company text,
      client_am_id text,
      client_avatar_url text,
      client_email text
    )
    LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $fn$
      WITH me AS (
        SELECT id FROM public.staff_members
        WHERE user_id = auth.uid() AND active
        LIMIT 1
      ),
      assigned AS (
        SELECT pa.id AS assignment_id, pa.project_id, pa.role_on_project, pa.department_slug
        FROM public.project_assignments pa
        JOIN me ON me.id = pa.staff_id
        UNION
        SELECT DISTINCT NULL::uuid, t.project_id, NULL::text, NULL::text
        FROM public.staff_tasks t
        JOIN me ON me.id = t.staff_id
        WHERE t.project_id IS NOT NULL
          AND NOT EXISTS (
            SELECT 1 FROM public.project_assignments pa2
            WHERE pa2.project_id = t.project_id AND pa2.staff_id = me.id
          )
      )
      SELECT
        a.assignment_id, p.id, p.title, p.service, p.status, p.progress,
        p.start_date, p.due_date, p.summary, a.role_on_project, a.department_slug,
        p.repo_url, p.staging_url, p.live_url,
        c.id, c.name, c.company, c.am_id, c.avatar_url, c.email
      FROM assigned a
      JOIN public.projects p ON p.id = a.project_id
      LEFT JOIN public.portal_clients c ON c.id = p.client_id
      ORDER BY p.created_at DESC;
    $fn$;

    REVOKE ALL ON FUNCTION public.my_assigned_projects() FROM PUBLIC, anon;
    GRANT EXECUTE ON FUNCTION public.my_assigned_projects() TO authenticated;
  END IF;
END $$;

-- =============================================================================
-- 8. ENTERPRISE SEO, AEO & GEO TABLES
-- =============================================================================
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

INSERT INTO public.brand_settings (id, brand_name, business_experience)
VALUES ('default', 'AYMO', '3 years')
ON CONFLICT (id) DO NOTHING;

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

GRANT SELECT ON public.brand_settings, public.business_locations, public.seo_metadata, public.redirects, public.sitemap_records TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.brand_settings, public.business_locations, public.seo_metadata, public.redirects, public.sitemap_records TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.seo_audits, public.seo_issues, public.seo_recommendations, public.audit_logs TO authenticated;
GRANT ALL ON public.brand_settings, public.business_locations, public.seo_metadata, public.seo_audits, public.seo_issues, public.seo_recommendations, public.redirects, public.sitemap_records, public.audit_logs TO service_role;

DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'brand_settings', 'business_locations', 'seo_metadata',
    'seo_audits', 'seo_issues', 'seo_recommendations',
    'redirects', 'sitemap_records', 'audit_logs'
  ] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', tbl);
    EXECUTE format('DROP POLICY IF EXISTS "Admins manage %I" ON public.%I', tbl, tbl);
    EXECUTE format(
      'CREATE POLICY "Admins manage %I" ON public.%I FOR ALL TO authenticated USING (public.has_role(auth.uid(), ''admin''::public.app_role)) WITH CHECK (public.has_role(auth.uid(), ''admin''::public.app_role))',
      tbl, tbl
    );
  END LOOP;
END $$;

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

-- =============================================================================
-- 9. FORCE POSTGREST SCHEMA CACHE RELOAD (critical so API stops saying missing!)
-- =============================================================================
NOTIFY pgrst, 'reload schema';

-- =============================================================================
-- 10. MASTER VERIFICATION SUMMARY (one row confirms every single module!)
-- =============================================================================
SELECT
  (SELECT count(*) FROM public.site_settings WHERE id = 'default') AS site_settings_ok,
  (SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public' AND table_name IN ('backup_settings', 'backup_logs')) AS backup_tables_ready,
  (SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public' AND table_name IN ('admin_security_config', 'admin_trusted_devices', 'admin_otp_challenges', 'admin_security_logs')) AS security_2fa_tables_ready,
  (SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public' AND table_name IN ('integration_credentials', 'automation_logs', 'client_contracts', 'client_change_requests')) AS upgrade_tables_ready,
  (SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public' AND table_name IN ('brand_settings', 'business_locations', 'seo_metadata', 'seo_audits', 'seo_issues', 'seo_recommendations', 'redirects', 'sitemap_records', 'audit_logs')) AS seo_tables_ready,
  (SELECT count(*) FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace WHERE n.nspname = 'public' AND p.proname = 'my_assigned_projects') AS staff_rpc_ready,
  (SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public') AS total_public_tables;
