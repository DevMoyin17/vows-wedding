-- =============================================================================
-- Private preview links (self-serve step 7).
--
-- A couple can share their draft before going live: /p/<token> shows the
-- draft to anyone holding the link (no sign-in), with replies switched off.
-- Tokens live in their own table with no policies, so nobody reads or writes
-- them directly; three functions do the work:
--
--   share_preview(invitation)    owner: returns the link token, creating it once
--   stop_sharing_preview(inv)    owner: deletes it (the old link stops working)
--   preview_by_token(token)      anyone: the draft behind a token, or nothing
-- =============================================================================

create table public.invitation_shares (
  invitation_id uuid primary key references public.invitations (id) on delete cascade,
  token text not null unique check (token ~ '^[a-f0-9]{32}$'),
  created_at timestamptz not null default now()
);

alter table public.invitation_shares enable row level security;
revoke all on public.invitation_shares from public, anon, authenticated;

create function public.share_preview(p_invitation uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_token text;
begin
  if not private.owns_invitation(p_invitation) then
    raise exception 'invitation_not_found';
  end if;
  select token into v_token from public.invitation_shares where invitation_id = p_invitation;
  if v_token is null then
    v_token := encode(extensions.gen_random_bytes(16), 'hex');
    insert into public.invitation_shares (invitation_id, token) values (p_invitation, v_token);
  end if;
  return v_token;
end;
$$;

create function public.stop_sharing_preview(p_invitation uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.owns_invitation(p_invitation) then
    raise exception 'invitation_not_found';
  end if;
  delete from public.invitation_shares where invitation_id = p_invitation;
end;
$$;

-- The couple's own link, if sharing is on (for the dashboard).
create function public.preview_token(p_invitation uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select s.token
  from public.invitation_shares s
  where s.invitation_id = p_invitation and private.owns_invitation(p_invitation);
$$;

-- The draft behind a link. Archived invitations are not shown.
create function public.preview_by_token(p_token text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'slug', i.slug,
    'template', i.template,
    'package', i.package,
    'content', i.draft_content,
    'rsvpDeadline', i.rsvp_deadline,
    'sharedSeatCap', i.shared_seat_cap,
    'updatedAt', i.updated_at
  )
  from public.invitation_shares s
  join public.invitations i on i.id = s.invitation_id
  where p_token ~ '^[a-f0-9]{32}$'
    and s.token = p_token
    and i.status <> 'archived';
$$;

revoke execute on function public.share_preview(uuid) from public, anon;
revoke execute on function public.stop_sharing_preview(uuid) from public, anon;
revoke execute on function public.preview_token(uuid) from public, anon;
grant execute on function public.share_preview(uuid) to authenticated;
grant execute on function public.stop_sharing_preview(uuid) to authenticated;
grant execute on function public.preview_token(uuid) to authenticated;

revoke execute on function public.preview_by_token(text) from public;
grant execute on function public.preview_by_token(text) to anon, authenticated;
