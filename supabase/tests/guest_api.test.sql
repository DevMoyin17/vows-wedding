-- =============================================================================
-- Security and behaviour tests for the guest API.
-- Runs inside a transaction that is always rolled back: nothing is persisted.
--
--   npx supabase db query --remote --file supabase/tests/guest_api.test.sql
--
-- Any failed assertion aborts with an error; success prints 'all guest api tests passed'.
-- =============================================================================

begin;

-- Fixtures (as the table owner) -------------------------------------------------
insert into public.invitations (id, slug, template, status, content, shared_seat_cap)
values
  ('00000000-0000-0000-0000-0000000000a1', 'test-published', 'terracotta', 'published', '{"couple":{"one":"A","two":"B"}}', 2),
  ('00000000-0000-0000-0000-0000000000a2', 'test-draft', 'terracotta', 'draft', '{}', 2),
  ('00000000-0000-0000-0000-0000000000a3', 'test-closed', 'terracotta', 'published', '{}', 2);
update public.invitations set rsvp_deadline = now() - interval '1 day'
where slug = 'test-closed';

insert into public.guests (id, invitation_id, name, phone, seats_allowed, token)
values
  ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000a1', 'Aunty Funke', '08031234567', 3, 'TOKENfunke01'),
  ('00000000-0000-0000-0000-0000000000b2', '00000000-0000-0000-0000-0000000000a2', 'Draft Guest', null, 1, 'TOKENdraft01');

do $$
declare
  ok boolean;
  n int;
begin
  -- Phone normalisation -----------------------------------------------------------
  assert public.normalize_phone('08031234567') = '+2348031234567', 'local 080 number';
  assert public.normalize_phone('+234 803 123 4567') = '+2348031234567', 'international with spaces';
  assert public.normalize_phone('2348031234567') = '+2348031234567', '234 prefix';
  assert public.normalize_phone('8031234567') = '+2348031234567', '10-digit local';
  assert public.normalize_phone('00447911123456') = '+447911123456', '00 prefix';
  assert public.normalize_phone('+447911123456') = '+447911123456', 'foreign number';
  assert public.normalize_phone('12345') is null, 'too short';
  assert public.normalize_phone('hello') is null, 'not a number';
  assert public.normalize_phone('+23480312345') is null, 'Nigerian number with wrong length';

  -- Tokens ------------------------------------------------------------------------
  assert private.generate_guest_token() ~ '^[A-HJ-NP-Za-km-z2-9]{12}$', 'token format';
end $$;

-- Everything below runs as an anonymous visitor ----------------------------------
set local role anon;

do $$
declare
  ok boolean;
  j jsonb;
begin
  -- No direct table access ---------------------------------------------------------
  begin
    perform 1 from public.invitations limit 1;
    raise exception 'anon could read invitations';
  exception when insufficient_privilege then null;
  end;
  begin
    perform 1 from public.guests limit 1;
    raise exception 'anon could read guests';
  exception when insufficient_privilege then null;
  end;
  begin
    perform 1 from public.rsvps limit 1;
    raise exception 'anon could read rsvps';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.rsvps (invitation_id, name, choice, attending_count, source, phone_normalized)
    values ('00000000-0000-0000-0000-0000000000a1', 'x', 'accepts', 1, 'shared', '+2348000000000');
    raise exception 'anon could insert rsvps';
  exception when insufficient_privilege then null;
  end;

  -- Internal helpers are not callable --------------------------------------------
  begin
    perform private.generate_guest_token();
    raise exception 'anon could call generate_guest_token';
  exception when insufficient_privilege then null;
  end;
  begin
    perform private.is_admin();
    raise exception 'anon could call is_admin';
  exception when insufficient_privilege then null;
  end;

  -- get_invitation -----------------------------------------------------------------
  j := public.get_invitation('test-published');
  assert j ->> 'slug' = 'test-published', 'published invitation is visible';
  assert j ->> 'template' = 'terracotta', 'the template is returned';
  assert (j ->> 'sharedSeatCap')::int = 2, 'seat cap returned';
  assert public.get_invitation('TEST-Published ') is not null, 'slug is case/space-insensitive';
  assert public.get_invitation('test-draft') is null, 'draft invitation is hidden';
  assert public.get_invitation('does-not-exist') is null, 'unknown slug is null';

  -- invitation_route (used by the request proxy) ------------------------------
  assert public.invitation_route('test-published') = '{"package": "signature"}'::jsonb, 'route returns the package';
  assert public.invitation_route(' Test-Published ') is not null, 'route slug is case/space-insensitive';
  assert public.invitation_route('test-draft') is null, 'route hides drafts';
  assert public.invitation_route('does-not-exist') is null, 'route: unknown slug is null';

  -- get_guest ----------------------------------------------------------------------
  j := public.get_guest('test-published', 'TOKENfunke01');
  assert j ->> 'name' = 'Aunty Funke', 'guest found by token';
  assert (j ->> 'seatsAllowed')::int = 3, 'seat allowance returned';
  assert j -> 'reply' = 'null'::jsonb, 'no reply yet';
  assert public.get_guest('test-published', 'WRONGtoken00') is null, 'wrong token is null';
  assert public.get_guest('test-draft', 'TOKENdraft01') is null, 'guest of a draft is hidden';
  assert public.get_guest('test-closed', 'TOKENfunke01') is null, 'token only works on its own invitation';

  -- submit_rsvp_personal -------------------------------------------------------------
  j := public.submit_rsvp_personal('test-published', 'TOKENfunke01', 'accepts', 3, '  Can''t wait!  ');
  assert (j ->> 'attendingCount')::int = 3, 'personal reply saved';
  assert j ->> 'note' = 'Can''t wait!', 'note trimmed';
  j := public.submit_rsvp_personal('test-published', 'TOKENfunke01', 'declines', 0, null);
  assert j ->> 'choice' = 'declines', 'personal reply updated, not duplicated';
  j := public.get_guest('test-published', 'TOKENfunke01');
  assert j -> 'reply' ->> 'choice' = 'declines', 'guest sees their updated reply';

  begin
    perform public.submit_rsvp_personal('test-published', 'TOKENfunke01', 'accepts', 4, null);
    raise exception 'personal: exceeded seat allowance';
  exception when raise_exception then
    assert sqlerrm = 'too_many_seats', 'personal: expected too_many_seats, got ' || sqlerrm;
  end;
  begin
    perform public.submit_rsvp_personal('test-published', 'WRONGtoken00', 'accepts', 1, null);
    raise exception 'personal: wrong token accepted';
  exception when raise_exception then
    assert sqlerrm = 'guest_not_found', 'personal: expected guest_not_found, got ' || sqlerrm;
  end;
  begin
    perform public.submit_rsvp_personal('test-draft', 'TOKENdraft01', 'accepts', 1, null);
    raise exception 'personal: draft accepted';
  exception when raise_exception then
    assert sqlerrm = 'invitation_not_found', 'personal: expected invitation_not_found, got ' || sqlerrm;
  end;
  begin
    perform public.submit_rsvp_personal('test-published', 'TOKENfunke01', 'accepts', 0, null);
    raise exception 'personal: accepts with 0 people';
  exception when raise_exception then
    assert sqlerrm = 'invalid_count', 'personal: expected invalid_count, got ' || sqlerrm;
  end;
  begin
    perform public.submit_rsvp_personal('test-published', 'TOKENfunke01', 'maybe', 1, null);
    raise exception 'personal: invalid choice accepted';
  exception when raise_exception then
    assert sqlerrm = 'invalid_choice', 'personal: expected invalid_choice, got ' || sqlerrm;
  end;

  -- submit_rsvp_shared ---------------------------------------------------------------
  j := public.submit_rsvp_shared('test-published', 'Tolu Ade', '0803 999 8888', 'accepts', 2, null);
  assert j ->> 'name' = 'Tolu Ade', 'shared reply saved';
  j := public.submit_rsvp_shared('test-published', 'Tolu Adebayo', '+2348039998888', 'accepts', 1, 'Plus one cancelled');
  assert j ->> 'name' = 'Tolu Adebayo', 'same phone in another format updates the reply';
  assert (j ->> 'attendingCount')::int = 1, 'updated count';
  assert j ? 'phone' = false, 'phone number is never echoed back';

  begin
    perform public.submit_rsvp_shared('test-published', 'Big Family', '08030000000', 'accepts', 3, null);
    raise exception 'shared: exceeded seat cap';
  exception when raise_exception then
    assert sqlerrm = 'too_many_seats', 'shared: expected too_many_seats, got ' || sqlerrm;
  end;
  begin
    perform public.submit_rsvp_shared('test-published', 'No Phone', '123', 'accepts', 1, null);
    raise exception 'shared: invalid phone accepted';
  exception when raise_exception then
    assert sqlerrm = 'invalid_phone', 'shared: expected invalid_phone, got ' || sqlerrm;
  end;
  begin
    perform public.submit_rsvp_shared('test-published', '   ', '08030000000', 'accepts', 1, null);
    raise exception 'shared: blank name accepted';
  exception when raise_exception then
    assert sqlerrm = 'name_required', 'shared: expected name_required, got ' || sqlerrm;
  end;
  begin
    perform public.submit_rsvp_shared('test-published', 'Long', '08030000000', 'accepts', 1, repeat('x', 1001));
    raise exception 'shared: long note accepted';
  exception when raise_exception then
    assert sqlerrm = 'note_too_long', 'shared: expected note_too_long, got ' || sqlerrm;
  end;
  begin
    perform public.submit_rsvp_shared('test-closed', 'Late', '08030000000', 'accepts', 1, null);
    raise exception 'shared: closed invitation accepted';
  exception when raise_exception then
    assert sqlerrm = 'rsvp_closed', 'shared: expected rsvp_closed, got ' || sqlerrm;
  end;
end $$;

reset role;

-- Exactly two replies exist: one personal, one shared (no duplicates).
do $$
begin
  assert (select count(*) from public.rsvps where invitation_id = '00000000-0000-0000-0000-0000000000a1') = 2,
    'expected exactly 2 replies';
end $$;

select 'all guest api tests passed' as result;

rollback;
