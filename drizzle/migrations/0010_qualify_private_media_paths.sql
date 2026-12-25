DROP POLICY IF EXISTS "Active clients upload own media" ON storage.objects;
CREATE POLICY "Active clients upload own media" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'media'
    AND (storage.foldername(objects.name))[1] = ANY (ARRAY['documents','billing-requests','clients','chat']::text[])
    AND EXISTS (
      SELECT 1 FROM public.portal_clients c
      WHERE c.user_id = auth.uid()
        AND c.active = true
        AND c.id::text = (storage.foldername(objects.name))[2]
    )
  );

DROP POLICY IF EXISTS "Authenticated read media" ON storage.objects;
CREATE POLICY "Authenticated read media" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'media'
    AND (
      public.has_role(auth.uid(), 'admin'::public.app_role)
      OR (
        (storage.foldername(objects.name))[1] = ANY (ARRAY['documents','client-docs','billing-requests','payment-proofs','clients','chat']::text[])
        AND EXISTS (
          SELECT 1 FROM public.portal_clients c
          WHERE c.user_id = auth.uid()
            AND c.active = true
            AND c.id::text = (storage.foldername(objects.name))[2]
        )
      )
      OR (
        (storage.foldername(objects.name))[1] = 'staff-docs'
        AND EXISTS (
          SELECT 1 FROM public.staff_members s
          WHERE s.user_id = auth.uid()
            AND s.active = true
            AND 'documents' = ANY(s.modules)
            AND s.id::text = (storage.foldername(objects.name))[2]
        )
      )
      OR (
        (storage.foldername(objects.name))[1] = 'chat'
        AND EXISTS (
          SELECT 1 FROM public.projects p
          WHERE p.client_id::text = (storage.foldername(objects.name))[2]
            AND public.is_staff_on_project(p.id)
        )
      )
      OR (
        owner_id = auth.uid()::text
        AND coalesce((storage.foldername(objects.name))[1], '') <> ALL
          (ARRAY['documents','client-docs','billing-requests','payment-proofs','staff-docs']::text[])
      )
    )
  );