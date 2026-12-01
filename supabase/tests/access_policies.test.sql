-- =============================================================================
-- Row level security tests for signed-in users (couples and admins).
-- Runs inside a transaction that is always rolled back: nothing is persisted.
--
--   npx supabase db query --remote --file supabase/tests/access_policies.test.sql
-- =============================================================================

begin;

-- Fixtures: two couples and one admin. Profiles are created by the auth trigger.
insert into auth.users (id, email, aud, role)
values
  ('00000000-0000-0000-0000-00000000c001', 'couple-one@test.vows', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-00000000c002', 'couple-two@test.vows', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-00000000ad01', 'admin@test.vows', 'authenticated', 'authenticated');

update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-00000000ad01';

insert into public.invitations (id, slug, template, owner_id, status)
values
  ('00000000-0000-0000-0000-0000000000a1', 'test-one', 'terracotta', '00000000-0000-0000-0000-00000000c001', 'published'),
  ('00000000-0000-0000-0000-0000000000a2', 'test-two', 'terracotta', '00000000-0000-0000-0000-00000000c002', 'draft');

insert into public.guests (invitation_id, name, seats_allowed)
values
  ('00000000-0000-0000-0000-0000000000a1', 'Guest of one', 2),
  ('00000000-0000-0000-0000-0000000000a2', 'Guest of two', 2);

insert into public.rsvps (invitation_id, name, phone_normalized, choice, attending_count, source)
values
  ('00000000-0000-0000-0000-0000000000a1', 'Reply to one', '+2348000000001', 'accepts', 1, 'shared'),
  ('00000000-0000-0000-0000-0000000000a2', 'Reply to two', '+2348000000002', 'accepts', 1, 'shared');

do $$
begin
  assert (select count(*) from public.profiles where email like '%@test.vows') = 3,
    'auth trigger creates a profile per user';
  assert (select role from public.profiles where email = 'couple-one@test.vows') = 'couple',
    'new users default to the couple role';
end $$;

-- Couple one ---------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000c001","role":"authenticated"}', true);

do $$
declare n int;
begin
  assert (select count(*) from public.invitations where slug like 'test-%') = 1, 'couple sees only own invitation';
  assert (select slug from public.invitations where slug like 'test-%') = 'test-one', 'it is their invitation';
  assert (select count(*) from public.guests where name like 'Guest of %') = 1, 'couple sees only own guests';
  assert (select count(*) from public.rsvps where name like 'Reply to %') = 1, 'couple sees only own replies';
  assert (select count(*) from public.profiles where email like '%@test.vows') = 1, 'couple sees only own profile';

  -- Other couples' rows are invisible to writes (silently filtered by RLS).
  update public.invitations set package = 'luxe' where slug = 'test-two';
  get diagnostics n = row_count;
  assert n = 0, 'couple cannot update another couple''s invitation';

  -- Their own invitation: allowed columns only (the self-serve rules are in self_serve.test.sql).
  update public.invitations set shared_seat_cap = 3 where slug = 'test-one';
  get diagnostics n = row_count;
  assert n = 1, 'couple can edit their own invitation';

  begin
    update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-00000000c001';
    raise exception 'couple could promote themselves to admin';
  exception when raise_exception then
    if sqlerrm <> 'forbidden_change' then raise; end if;
  end;

  delete from public.rsvps where name like 'Reply to %';
  get diagnostics n = row_count;
  assert n = 0, 'couple cannot delete replies';

  begin
    insert into public.guests (invitation_id, name) values ('00000000-0000-0000-0000-0000000000a1', 'Sneaky');
    raise exception 'couple could insert a guest';
  exception when insufficient_privilege then null;
  end;

  assert (select private.is_admin()) = false, 'couple is not an admin';
end $$;

-- Admin ----------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000ad01","role":"authenticated"}', true);

do $$
declare n int;
begin
  assert (select private.is_admin()) = true, 'admin is recognised';
  assert (select count(*) from public.invitations where slug like 'test-%') = 2, 'admin sees all invitations';
  assert (select count(*) from public.guests where name like 'Guest of %') = 2, 'admin sees all guests';
  assert (select count(*) from public.rsvps where name like 'Reply to %') = 2, 'admin sees all replies';

  update public.invitations set status = 'published' where slug = 'test-two';
  get diagnostics n = row_count;
  assert n = 1, 'admin can update invitations';

  insert into public.guests (invitation_id, name, seats_allowed)
  values ('00000000-0000-0000-0000-0000000000a2', 'Added by admin', 4);
  assert (select token from public.guests where name = 'Added by admin') ~ '^[A-HJ-NP-Za-km-z2-9]{12}$',
    'admin-created guest gets a token automatically';
end $$;

reset role;

select 'all access policy tests passed' as result;

rollback;
