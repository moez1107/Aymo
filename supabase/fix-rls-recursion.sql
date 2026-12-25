-- =============================================================================
-- AYMO DIGITAL — FIX INFINITE RLS RECURSION (HTTP 500 on portal_clients/projects)
-- Run this once in Supabase Dashboard -> SQL Editor -> New query.
-- Completely idempotent: does NOT delete or modify any data rows.
-- =============================================================================

-- 1. SECURITY DEFINER helpers break cross-table RLS recursion cleanly
CREATE OR REPLACE FUNCTION public.is_staff_on_project_or_task(_project uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT auth.uid() IS NOT NULL AND (
    EXISTS (
      SELECT 1
      FROM public.project_assignments pa
      JOIN public.staff_members s ON s.id = pa.staff_id
      WHERE pa.project_id = _project
        AND s.user_id = auth.uid()
        AND s.active
    )
    OR EXISTS (
      SELECT 1
      FROM public.staff_tasks t
      JOIN public.staff_members s ON s.id = t.staff_id
      WHERE t.project_id = _project
        AND s.user_id = auth.uid()
        AND s.active
    )
  );
$$;

CREATE OR REPLACE FUNCTION public.is_staff_assigned_to_client(_client_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1
    FROM public.projects p
    WHERE p.client_id = _client_id
      AND public.is_staff_on_project_or_task(p.id)
  );
$$;

CREATE OR REPLACE FUNCTION public.is_client_of_project(_project uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1
    FROM public.projects p
    JOIN public.portal_clients c ON c.id = p.client_id
    WHERE p.id = _project
      AND c.user_id = auth.uid()
      AND c.active = true
  );
$$;

REVOKE ALL ON FUNCTION public.is_staff_on_project_or_task(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_staff_on_project_or_task(uuid) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.is_staff_assigned_to_client(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_staff_assigned_to_client(uuid) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.is_client_of_project(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_client_of_project(uuid) TO authenticated, service_role;

-- 2. Replace recursive RLS policies on projects, portal_clients, and project_assignments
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

-- 3. Ensure admin media storage policy uses explicit public.app_role cast
INSERT INTO storage.buckets (id, name, public)
VALUES ('media', 'media', false)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Admins manage media" ON storage.objects;
CREATE POLICY "Admins manage media" ON storage.objects
  FOR ALL TO authenticated
  USING (bucket_id = 'media' AND public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (bucket_id = 'media' AND public.has_role(auth.uid(), 'admin'::public.app_role));

-- 4. Reload PostgREST schema cache & verify
NOTIFY pgrst, 'reload schema';

SELECT
  (SELECT count(*) FROM public.user_roles WHERE role = 'admin'::public.app_role) AS admin_users,
  (SELECT count(*) FROM storage.migrations) AS storage_migrations,
  (SELECT count(*) FROM storage.buckets WHERE id IN ('media', 'chat-uploads')) AS required_buckets;
