CREATE OR REPLACE FUNCTION public.get_my_portal_client()
RETURNS SETOF public.portal_clients
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT pc.*
  FROM public.portal_clients pc
  WHERE auth.uid() IS NOT NULL
    AND pc.user_id = auth.uid()
    AND pc.active = true
  LIMIT 1;
$$;
REVOKE ALL ON FUNCTION public.get_my_portal_client() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_portal_client() TO authenticated, service_role;