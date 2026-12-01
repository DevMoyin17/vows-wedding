-- =============================================================================
-- Templates are the tiers.
--
-- A couple chooses one of three templates (Essential, Signature, Luxe) and
-- the template is the package: it decides both the design and the features.
-- The separate `template` column is therefore gone; `package` is the choice.
-- =============================================================================

alter table public.invitations drop column template;

create or replace function public.get_invitation(p_slug text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'slug', i.slug,
    'package', i.package,
    'content', i.content,
    'rsvpDeadline', i.rsvp_deadline,
    'sharedSeatCap', i.shared_seat_cap,
    'updatedAt', i.updated_at
  )
  from public.invitations i
  where i.slug = lower(trim(p_slug)) and i.status = 'published';
$$;
