-- =============================================================================
-- VOWS guest API
--
-- The only way anonymous guests reach the database. Every function:
--   * is SECURITY DEFINER with an empty search_path,
--   * only sees PUBLISHED invitations,
--   * returns the caller's own data and never anyone else's.
--
-- Errors are raised with stable message codes the app maps to friendly copy:
--   invitation_not_found, guest_not_found, rsvp_closed, invalid_choice,
--   invalid_count, too_many_seats, name_required, invalid_phone, note_too_long
-- =============================================================================

-- Internal: validate the common reply fields. Raises on invalid input.
create function public._check_reply(p_choice text, p_count int, p_note text)
returns void
language plpgsql
immutable
set search_path = ''
as $$
begin
  if p_choice is null or p_choice not in ('accepts', 'declines') then
    raise exception 'invalid_choice';
  end if;
  if p_count is null
     or (p_choice = 'accepts' and p_count < 1)
     or (p_choice = 'declines' and p_count <> 0) then
    raise exception 'invalid_count';
  end if;
  if p_note is not null and length(p_note) > 1000 then
    raise exception 'note_too_long';
  end if;
end;
$$;

-- Internal: shape of a reply as returned to guests.
create function public._reply_json(r public.rsvps)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select jsonb_build_object(
    'name', r.name,
    'choice', r.choice,
    'attendingCount', r.attending_count,
    'note', r.note,
    'updatedAt', r.updated_at
  );
$$;

-- ---------------------------------------------------------------------------
-- get_invitation(slug) → the published invitation, or null
-- ---------------------------------------------------------------------------

create function public.get_invitation(p_slug text)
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
    'content', i.content,
    'rsvpDeadline', i.rsvp_deadline,
    'sharedSeatCap', i.shared_seat_cap,
    'updatedAt', i.updated_at
  )
  from public.invitations i
  where i.slug = lower(trim(p_slug)) and i.status = 'published';
$$;

-- ---------------------------------------------------------------------------
-- get_guest(slug, token) → the guest behind a personal link, or null
-- ---------------------------------------------------------------------------

create function public.get_guest(p_slug text, p_token text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'name', g.name,
    'seatsAllowed', g.seats_allowed,
    'reply', (select public._reply_json(r) from public.rsvps r where r.guest_id = g.id)
  )
  from public.guests g
  join public.invitations i on i.id = g.invitation_id
  where i.slug = lower(trim(p_slug))
    and i.status = 'published'
    and g.token = trim(p_token);
$$;

-- ---------------------------------------------------------------------------
-- submit_rsvp_personal: reply (or update a reply) from a personal link
-- ---------------------------------------------------------------------------

create function public.submit_rsvp_personal(
  p_slug text,
  p_token text,
  p_choice text,
  p_count int,
  p_note text default null
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_inv public.invitations;
  v_guest public.guests;
  v_row public.rsvps;
  v_note text := nullif(trim(p_note), '');
begin
  select * into v_inv from public.invitations
  where slug = lower(trim(p_slug)) and status = 'published';
  if v_inv.id is null then
    raise exception 'invitation_not_found';
  end if;

  if v_inv.rsvp_deadline is not null and now() > v_inv.rsvp_deadline then
    raise exception 'rsvp_closed';
  end if;

  select * into v_guest from public.guests
  where invitation_id = v_inv.id and token = trim(p_token);
  if v_guest.id is null then
    raise exception 'guest_not_found';
  end if;

  perform public._check_reply(p_choice, p_count, v_note);
  if p_count > v_guest.seats_allowed then
    raise exception 'too_many_seats';
  end if;

  insert into public.rsvps (invitation_id, guest_id, name, phone, phone_normalized,
                            choice, attending_count, note, source)
  values (v_inv.id, v_guest.id, v_guest.name, v_guest.phone, public.normalize_phone(v_guest.phone),
          p_choice::public.rsvp_choice, p_count, v_note, 'personal')
  on conflict (guest_id) where guest_id is not null
  do update set
    name = excluded.name,
    choice = excluded.choice,
    attending_count = excluded.attending_count,
    note = excluded.note
  returning * into v_row;

  return public._reply_json(v_row);
end;
$$;

-- ---------------------------------------------------------------------------
-- submit_rsvp_shared: reply from the shared link, identified by phone number
-- ---------------------------------------------------------------------------

create function public.submit_rsvp_shared(
  p_slug text,
  p_name text,
  p_phone text,
  p_choice text,
  p_count int,
  p_note text default null
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_inv public.invitations;
  v_row public.rsvps;
  v_name text := trim(coalesce(p_name, ''));
  v_phone text := public.normalize_phone(p_phone);
  v_note text := nullif(trim(p_note), '');
begin
  select * into v_inv from public.invitations
  where slug = lower(trim(p_slug)) and status = 'published';
  if v_inv.id is null then
    raise exception 'invitation_not_found';
  end if;

  if v_inv.rsvp_deadline is not null and now() > v_inv.rsvp_deadline then
    raise exception 'rsvp_closed';
  end if;

  if length(v_name) = 0 or length(v_name) > 120 then
    raise exception 'name_required';
  end if;
  if v_phone is null then
    raise exception 'invalid_phone';
  end if;

  perform public._check_reply(p_choice, p_count, v_note);
  if p_count > v_inv.shared_seat_cap then
    raise exception 'too_many_seats';
  end if;

  insert into public.rsvps (invitation_id, guest_id, name, phone, phone_normalized,
                            choice, attending_count, note, source)
  values (v_inv.id, null, v_name, trim(p_phone), v_phone,
          p_choice::public.rsvp_choice, p_count, v_note, 'shared')
  on conflict (invitation_id, phone_normalized) where guest_id is null
  do update set
    name = excluded.name,
    phone = excluded.phone,
    choice = excluded.choice,
    attending_count = excluded.attending_count,
    note = excluded.note
  returning * into v_row;

  return public._reply_json(v_row);
end;
$$;

-- ---------------------------------------------------------------------------
-- Privileges: only the four guest functions are callable by guests.
-- ---------------------------------------------------------------------------

revoke execute on function public._check_reply(text, int, text) from public, anon, authenticated;
revoke execute on function public._reply_json(public.rsvps) from public, anon, authenticated;

revoke execute on function public.get_invitation(text) from public;
revoke execute on function public.get_guest(text, text) from public;
revoke execute on function public.submit_rsvp_personal(text, text, text, int, text) from public;
revoke execute on function public.submit_rsvp_shared(text, text, text, text, int, text) from public;

grant execute on function public.get_invitation(text) to anon, authenticated;
grant execute on function public.get_guest(text, text) to anon, authenticated;
grant execute on function public.submit_rsvp_personal(text, text, text, int, text) to anon, authenticated;
grant execute on function public.submit_rsvp_shared(text, text, text, text, int, text) to anon, authenticated;
