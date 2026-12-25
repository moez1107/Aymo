-- =============================================================================
-- FIX: Team Members Can See Their Assigned Projects & Clients
-- Run this ONE small script in Supabase Dashboard -> SQL Editor -> New query.
-- Safe & idempotent: does NOT delete or modify any data rows.
-- =============================================================================

-- 1. Allow staff members assigned via project_assignments OR staff_tasks
--    to READ their assigned rows in public.projects.
DROP POLICY IF EXISTS "staff read assigned projects" ON public.projects;
CREATE POLICY "staff read assigned projects" ON public.projects
  FOR SELECT TO authenticated
  USING (
    public.is_staff_on_project(projects.id)
    OR EXISTS (
      SELECT 1
      FROM public.staff_tasks t
      JOIN public.staff_members s ON s.id = t.staff_id
      WHERE t.project_id = projects.id
        AND s.user_id = auth.uid()
        AND s.active
    )
  );

-- 2. Allow staff members assigned to a client's project to READ that client's
--    basic record in public.portal_clients (so they know who they work for).
DROP POLICY IF EXISTS "staff read assigned clients" ON public.portal_clients;
CREATE POLICY "staff read assigned clients" ON public.portal_clients
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.projects p
      WHERE p.client_id = portal_clients.id
        AND (
          public.is_staff_on_project(p.id)
          OR EXISTS (
            SELECT 1
            FROM public.staff_tasks t
            JOIN public.staff_members s ON s.id = t.staff_id
            WHERE t.project_id = p.id
              AND s.user_id = auth.uid()
              AND s.active
          )
        )
    )
  );

-- 3. Combined SECURITY DEFINER RPC: returns every project assigned to the
--    currently logged-in staff member WITH client details in a single call.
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
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  WITH me AS (
    SELECT id FROM public.staff_members
    WHERE user_id = auth.uid() AND active
    LIMIT 1
  ),
  assigned AS (
    SELECT
      pa.id AS assignment_id,
      pa.project_id,
      pa.role_on_project,
      pa.department_slug
    FROM public.project_assignments pa
    JOIN me ON me.id = pa.staff_id
    UNION
    SELECT DISTINCT
      NULL::uuid AS assignment_id,
      t.project_id,
      NULL::text AS role_on_project,
      NULL::text AS department_slug
    FROM public.staff_tasks t
    JOIN me ON me.id = t.staff_id
    WHERE t.project_id IS NOT NULL
      AND NOT EXISTS (
        SELECT 1 FROM public.project_assignments pa2
        WHERE pa2.project_id = t.project_id AND pa2.staff_id = me.id
      )
  )
  SELECT
    a.assignment_id,
    p.id AS project_id,
    p.title,
    p.service,
    p.status,
    p.progress,
    p.start_date,
    p.due_date,
    p.summary,
    a.role_on_project,
    a.department_slug,
    p.repo_url,
    p.staging_url,
    p.live_url,
    c.id AS client_id,
    c.name AS client_name,
    c.company AS client_company,
    c.am_id AS client_am_id,
    c.avatar_url AS client_avatar_url,
    c.email AS client_email
  FROM assigned a
  JOIN public.projects p ON p.id = a.project_id
  LEFT JOIN public.portal_clients c ON c.id = p.client_id
  ORDER BY p.created_at DESC;
$$;

REVOKE ALL ON FUNCTION public.my_assigned_projects() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_assigned_projects() TO authenticated;

-- Quick confirmation
SELECT 'OK: staff project & client visibility policies updated' AS status;
