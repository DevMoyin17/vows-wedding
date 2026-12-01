-- =============================================================================
-- invitation_route(slug): the cheapest possible check for the request proxy.
--
-- Returns {"package": "..."} for a PUBLISHED invitation and null otherwise.
-- The proxy uses it to answer unknown invitations and sections with a real
-- HTTP 404 before the page starts streaming (with Cache Components the page
-- itself always starts with a 200). It deliberately returns no content.
-- =============================================================================

create function public.invitation_route(p_slug text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object('package', i.package)
  from public.invitations i
  where i.slug = lower(trim(p_slug)) and i.status = 'published';
$$;

revoke execute on function public.invitation_route(text) from public;
grant execute on function public.invitation_route(text) to anon, authenticated;
