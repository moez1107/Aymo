DROP POLICY IF EXISTS pa_read ON public.project_assignments;
CREATE POLICY pa_read ON public.project_assignments
  FOR SELECT TO authenticated
  USING (
    public.my_staff_id() IS NOT NULL
    OR EXISTS (
      SELECT 1
      FROM public.projects p
      WHERE p.id = project_assignments.project_id
        AND public.is_my_client(p.client_id)
    )
  );