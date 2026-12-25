DROP POLICY IF EXISTS "Public reads sections" ON public.page_sections;

DROP POLICY IF EXISTS presence_read_auth ON public.user_presence;
CREATE POLICY presence_read_conversation_contacts
  ON public.user_presence
  FOR SELECT
  TO authenticated
  USING (
    user_id = (select auth.uid())
    OR EXISTS (
      SELECT 1
      FROM public.conversation_participants AS viewer
      JOIN public.conversation_participants AS other
        ON other.conversation_id = viewer.conversation_id
      WHERE viewer.user_id = (select auth.uid())
        AND other.user_id = user_presence.user_id
    )
  );

DROP POLICY IF EXISTS "Authenticated read media" ON storage.objects;
CREATE POLICY "Authenticated read media"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'media'::text
    AND owner_id = (select auth.uid())::text
  );

DROP POLICY IF EXISTS chat_uploads_select ON storage.objects;
CREATE POLICY chat_uploads_select
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'chat-uploads'::text
    AND (
      owner_id = (select auth.uid())::text
      OR EXISTS (
        SELECT 1
        FROM public.conversation_participants AS participant
        WHERE participant.user_id = (select auth.uid())
          AND participant.conversation_id::text = (storage.foldername(name))[2]
      )
    )
  );