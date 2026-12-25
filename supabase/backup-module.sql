-- =============================================================================
-- AYMO DIGITAL — Automated Nightly Google Drive Backup Module
-- Run once in Supabase SQL Editor. Safe to re-run (idempotent).
-- Strict RLS: admins only via public.has_role(auth.uid(), 'admin').
-- Refresh tokens are encrypted server-side (AES-256-GCM) and never returned
-- to the browser.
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
  last_run_at timestamp with time zone,
  last_status text,
  last_error text,
  updated_at timestamp with time zone NOT NULL DEFAULT now()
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
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_backup_logs_created_at
  ON public.backup_logs (created_at DESC);

ALTER TABLE public.backup_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.backup_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "backup_settings_admin_all" ON public.backup_settings;
CREATE POLICY "backup_settings_admin_all"
  ON public.backup_settings
  FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "backup_logs_admin_read" ON public.backup_logs;
CREATE POLICY "backup_logs_admin_read"
  ON public.backup_logs
  FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "backup_logs_admin_insert" ON public.backup_logs;
CREATE POLICY "backup_logs_admin_insert"
  ON public.backup_logs
  FOR INSERT
  TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Seed the single default configuration row if missing
INSERT INTO public.backup_settings (id)
VALUES ('default')
ON CONFLICT (id) DO NOTHING;

-- Verify tables exist
SELECT id, target_email, drive_folder_name, array_length(selected_tables, 1) AS table_count, enabled, google_connected
FROM public.backup_settings;
