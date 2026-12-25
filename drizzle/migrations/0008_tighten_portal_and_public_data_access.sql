CREATE OR REPLACE FUNCTION public.is_my_client(_client_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.portal_clients c
    WHERE c.id = _client_id
      AND c.user_id = auth.uid()
      AND c.active = true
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

CREATE OR REPLACE FUNCTION public.is_my_staff(_staff_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.staff_members s
    WHERE s.id = _staff_id
      AND s.user_id = auth.uid()
      AND s.active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.is_staff_on_project(_project uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1
    FROM public.project_assignments pa
    JOIN public.staff_members s ON s.id = pa.staff_id
    WHERE pa.project_id = _project
      AND s.user_id = auth.uid()
      AND s.active = true
  );
$$;

REVOKE ALL ON FUNCTION public.is_my_client(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.is_client_of_project(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.is_my_staff(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.is_staff_on_project(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_my_client(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_client_of_project(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_my_staff(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_staff_on_project(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.search_directory(_q text)
RETURNS TABLE (user_id uuid, name text, email text, am_id text, kind text, department text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT s.user_id, s.name, s.email, s.am_id, 'staff'::text, coalesce(s.department_slug, s.department)
  FROM public.staff_members s
  WHERE auth.uid() IS NOT NULL
    AND s.user_id IS NOT NULL
    AND s.active = true
    AND length(coalesce(trim(_q), '')) <= 100
    AND (
      public.has_role(auth.uid(), 'admin'::public.app_role)
      OR EXISTS (
        SELECT 1
        FROM public.project_assignments mine
        JOIN public.staff_members requester ON requester.id = mine.staff_id
        JOIN public.project_assignments peer ON peer.project_id = mine.project_id
        WHERE requester.user_id = auth.uid()
          AND requester.active = true
          AND peer.staff_id = s.id
      )
    )
    AND (
      coalesce(trim(_q), '') = ''
      OR s.name ILIKE '%' || trim(_q) || '%'
      OR s.email ILIKE '%' || trim(_q) || '%'
      OR coalesce(s.am_id, '') ILIKE '%' || trim(_q) || '%'
    )
  UNION ALL
  SELECT c.user_id, c.name, c.email, c.am_id, 'client'::text, NULL::text
  FROM public.portal_clients c
  WHERE auth.uid() IS NOT NULL
    AND c.user_id IS NOT NULL
    AND c.active = true
    AND length(coalesce(trim(_q), '')) <= 100
    AND (
      public.has_role(auth.uid(), 'admin'::public.app_role)
      OR EXISTS (
        SELECT 1
        FROM public.project_assignments pa
        JOIN public.staff_members requester ON requester.id = pa.staff_id
        JOIN public.projects p ON p.id = pa.project_id
        WHERE p.client_id = c.id
          AND requester.user_id = auth.uid()
          AND requester.active = true
      )
    )
    AND (
      coalesce(trim(_q), '') = ''
      OR c.name ILIKE '%' || trim(_q) || '%'
      OR c.email ILIKE '%' || trim(_q) || '%'
      OR coalesce(c.am_id, '') ILIKE '%' || trim(_q) || '%'
    )
  LIMIT 40;
$$;
REVOKE ALL ON FUNCTION public.search_directory(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.search_directory(text) TO authenticated, service_role;

DROP POLICY IF EXISTS "Public read seo_metadata" ON public.seo_metadata;
REVOKE SELECT ON public.seo_metadata FROM anon;

DROP POLICY IF EXISTS bc_insert_any ON public.blog_comments;
CREATE POLICY bc_insert_any ON public.blog_comments
  FOR INSERT TO anon, authenticated
  WITH CHECK (length(body) BETWEEN 3 AND 2000 AND approved = false);

REVOKE ALL ON FUNCTION public.increment_post_views(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.increment_post_views(uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.protect_staff_member_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.role() = 'service_role'
     OR public.has_role(auth.uid(), 'admin'::public.app_role) THEN
    RETURN NEW;
  END IF;

  IF NEW.user_id IS DISTINCT FROM OLD.user_id
     OR NEW.email IS DISTINCT FROM OLD.email
     OR NEW.role IS DISTINCT FROM OLD.role
     OR NEW.modules IS DISTINCT FROM OLD.modules
     OR NEW.department_slug IS DISTINCT FROM OLD.department_slug
     OR NEW.active IS DISTINCT FROM OLD.active
     OR NEW.am_id IS DISTINCT FROM OLD.am_id THEN
    RAISE EXCEPTION 'Only administrators may modify staff access settings.';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_protect_staff_member_fields ON public.staff_members;
CREATE TRIGGER trg_protect_staff_member_fields
  BEFORE UPDATE ON public.staff_members
  FOR EACH ROW EXECUTE FUNCTION public.protect_staff_member_fields();

DROP POLICY IF EXISTS "staff read own documents" ON public.staff_documents;
CREATE POLICY "staff read own documents" ON public.staff_documents
  FOR SELECT TO authenticated
  USING (
    public.is_my_staff(staff_id)
    AND EXISTS (
      SELECT 1 FROM public.staff_members s
      WHERE s.id = staff_documents.staff_id
        AND s.user_id = auth.uid()
        AND s.active = true
        AND 'documents' = ANY(s.modules)
    )
  );

DROP POLICY IF EXISTS smm_campaigns_staff ON public.smm_campaigns;
CREATE POLICY smm_campaigns_staff ON public.smm_campaigns
  FOR ALL TO authenticated
  USING (
    public.is_staff_on_project(smm_campaigns.project_id)
    AND EXISTS (
      SELECT 1 FROM public.staff_members s
      WHERE s.user_id = auth.uid()
        AND s.active = true
        AND (
          lower(coalesce(s.department_slug, '')) = ANY (ARRAY['smm','marketing','social-media','ads','manager']::text[])
          OR lower(coalesce(s.role, '')) = ANY (ARRAY['smm','marketing','manager']::text[])
          OR 'smm' = ANY(s.modules)
          OR 'marketing' = ANY(s.modules)
        )
    )
  )
  WITH CHECK (
    public.is_staff_on_project(smm_campaigns.project_id)
    AND EXISTS (
      SELECT 1 FROM public.staff_members s
      WHERE s.user_id = auth.uid()
        AND s.active = true
        AND (
          lower(coalesce(s.department_slug, '')) = ANY (ARRAY['smm','marketing','social-media','ads','manager']::text[])
          OR lower(coalesce(s.role, '')) = ANY (ARRAY['smm','marketing','manager']::text[])
          OR 'smm' = ANY(s.modules)
          OR 'marketing' = ANY(s.modules)
        )
    )
  );

DROP POLICY IF EXISTS smm_posts_staff ON public.smm_posts;
CREATE POLICY smm_posts_staff ON public.smm_posts
  FOR ALL TO authenticated
  USING (
    public.is_staff_on_project(smm_posts.project_id)
    AND EXISTS (
      SELECT 1 FROM public.staff_members s
      WHERE s.user_id = auth.uid()
        AND s.active = true
        AND (
          lower(coalesce(s.department_slug, '')) = ANY (ARRAY['smm','marketing','social-media','ads','manager']::text[])
          OR lower(coalesce(s.role, '')) = ANY (ARRAY['smm','marketing','manager']::text[])
          OR 'smm' = ANY(s.modules)
          OR 'marketing' = ANY(s.modules)
        )
    )
  )
  WITH CHECK (
    public.is_staff_on_project(smm_posts.project_id)
    AND EXISTS (
      SELECT 1 FROM public.staff_members s
      WHERE s.user_id = auth.uid()
        AND s.active = true
        AND (
          lower(coalesce(s.department_slug, '')) = ANY (ARRAY['smm','marketing','social-media','ads','manager']::text[])
          OR lower(coalesce(s.role, '')) = ANY (ARRAY['smm','marketing','manager']::text[])
          OR 'smm' = ANY(s.modules)
          OR 'marketing' = ANY(s.modules)
        )
    )
  );

CREATE OR REPLACE FUNCTION public.protect_design_request_client_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.role() = 'service_role'
     OR public.has_role(auth.uid(), 'admin'::public.app_role)
     OR public.is_staff_on_project(OLD.project_id) THEN
    RETURN NEW;
  END IF;

  IF NOT public.is_client_of_project(OLD.project_id) THEN
    RAISE EXCEPTION 'Only the project client may review this design request.';
  END IF;

  IF OLD.status <> 'delivered'
     OR NEW.id IS DISTINCT FROM OLD.id
     OR NEW.project_id IS DISTINCT FROM OLD.project_id
     OR NEW.staff_id IS DISTINCT FROM OLD.staff_id
     OR NEW.title IS DISTINCT FROM OLD.title
     OR NEW.brief IS DISTINCT FROM OLD.brief
     OR NEW.kind IS DISTINCT FROM OLD.kind
     OR NEW.status IS DISTINCT FROM OLD.status
     OR NEW.figma_url IS DISTINCT FROM OLD.figma_url
     OR NEW.preview_url IS DISTINCT FROM OLD.preview_url
     OR NEW.file_url IS DISTINCT FROM OLD.file_url
     OR NEW.due_date IS DISTINCT FROM OLD.due_date
     OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'Clients may only review delivered design work.';
  END IF;

  IF NEW.client_approved IS DISTINCT FROM OLD.client_approved
     AND NEW.client_approved IS NOT TRUE THEN
    RAISE EXCEPTION 'Client approval may only be set to approved.';
  END IF;

  IF OLD.client_approved IS TRUE
     AND NEW.revision_notes IS DISTINCT FROM OLD.revision_notes THEN
    RAISE EXCEPTION 'Approved design feedback cannot be changed.';
  END IF;
  RETURN NEW;
END;
$$;

DROP POLICY IF EXISTS design_requests_client_approve ON public.design_requests;
CREATE POLICY design_requests_client_approve ON public.design_requests
  FOR UPDATE TO authenticated
  USING (public.is_client_of_project(project_id) AND status = 'delivered')
  WITH CHECK (public.is_client_of_project(project_id) AND status = 'delivered');

DROP POLICY IF EXISTS cr_admin ON public.change_requests;
DROP POLICY IF EXISTS cr_client ON public.change_requests;
DROP POLICY IF EXISTS cr_client_select ON public.change_requests;
DROP POLICY IF EXISTS cr_client_insert ON public.change_requests;
CREATE POLICY cr_admin ON public.change_requests
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));
CREATE POLICY cr_client_select ON public.change_requests
  FOR SELECT TO authenticated
  USING (public.is_my_client(client_id));
CREATE POLICY cr_client_insert ON public.change_requests
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_my_client(client_id)
    AND status = 'pending'
    AND admin_notes IS NULL
    AND additional_cost IS NULL
    AND estimated_hours IS NULL
    AND resolved_at IS NULL
  );

DROP POLICY IF EXISTS cbr_admin ON public.client_billing_requests;
DROP POLICY IF EXISTS cbr_client ON public.client_billing_requests;
DROP POLICY IF EXISTS cbr_client_select ON public.client_billing_requests;
DROP POLICY IF EXISTS cbr_client_insert ON public.client_billing_requests;
CREATE POLICY cbr_admin ON public.client_billing_requests
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));
CREATE POLICY cbr_client_select ON public.client_billing_requests
  FOR SELECT TO authenticated
  USING (public.is_my_client(client_id));
CREATE POLICY cbr_client_insert ON public.client_billing_requests
  FOR INSERT TO authenticated
  WITH CHECK (public.is_my_client(client_id) AND status = 'pending' AND admin_notes IS NULL);