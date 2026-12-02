-- =============================================================================
-- Admin board: only admins may call the admin functions; each change is
-- written to the audit log; couples are refused.
-- Runs inside a transaction that is always rolled back.
-- =============================================================================

begin;

insert into auth.users (id, email, aud, role, email_confirmed_at)
values
  ('00000000-0000-0000-0000-00000000e101', 'admin@test.vows', 'authenticated', 'authenticated', now()),
  ('00000000-0000-0000-0000-00000000e102', 'couple@test.vows', 'authenticated', 'authenticated', now());
update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-00000000e101';

insert into public.invitations (id, slug, template, package, owner_id, status, paid_package, content, draft_content)
values ('00000000-0000-0000-0000-0000000000e9', 'admin-board-test', 'royalty', 'essential',
        '00000000-0000-0000-0000-00000000e102', 'published', 'essential', '{"city":"Ibadan"}', '{"city":"Ibadan"}');

-- a couple is refused everywhere
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000e102","role":"authenticated"}', true);
do $$
begin
  begin
    perform public.admin_stats();
    raise exception 'a couple read the stats';
  exception when raise_exception then
    if sqlerrm <> 'forbidden' then raise; end if;
  end;
  begin
    perform public.admin_set_invitation_status('00000000-0000-0000-0000-0000000000e9', 'draft', 'test');
    raise exception 'a couple unpublished';
  exception when raise_exception then
    if sqlerrm <> 'forbidden' then raise; end if;
  end;
  begin
    perform public.admin_set_price('essential', 1);
    raise exception 'a couple changed a price';
  exception when raise_exception then
    if sqlerrm <> 'forbidden' then raise; end if;
  end;
end $$;

-- the admin can do each, and every change is logged
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000e101","role":"authenticated"}', true);
do $$
declare
  v jsonb := public.admin_stats();
begin
  assert (v ->> 'live')::int >= 1, 'stats count live invitations';

  begin
    perform public.admin_set_invitation_status('00000000-0000-0000-0000-0000000000e9', 'draft', '');
    raise exception 'unpublished without a reason';
  exception when raise_exception then
    if sqlerrm <> 'reason_required' then raise; end if;
  end;

  perform public.admin_set_invitation_status('00000000-0000-0000-0000-0000000000e9', 'draft', 'reported');
  assert (select status from public.invitations where id = '00000000-0000-0000-0000-0000000000e9') = 'draft', 'unpublished';
  perform public.admin_set_invitation_status('00000000-0000-0000-0000-0000000000e9', 'published', 'resolved');
  assert (select status from public.invitations where id = '00000000-0000-0000-0000-0000000000e9') = 'published', 'back live';

  perform public.admin_grant_package('00000000-0000-0000-0000-0000000000e9', 'luxe', 'complimentary');
  assert (select paid_package from public.invitations where id = '00000000-0000-0000-0000-0000000000e9') = 'luxe', 'package granted';

  perform public.admin_set_expiry('00000000-0000-0000-0000-0000000000e9', '2030-01-01T00:00:00Z', 'asked');
  perform public.admin_reserve_slug('Some-Brand', true);
  assert public.check_slug('some-brand') = 'reserved', 'address reserved';
  perform public.admin_reserve_slug('some-brand', false);
  assert public.check_slug('some-brand') = 'available', 'address released';

  begin
    perform public.admin_set_role('00000000-0000-0000-0000-00000000e101', 'couple');
    raise exception 'an admin demoted themselves';
  exception when raise_exception then
    if sqlerrm <> 'cannot_change_own_role' then raise; end if;
  end;

  begin
    perform public.admin_set_price('essential', 5);
    raise exception 'a nonsense price was accepted';
  exception when raise_exception then
    if sqlerrm <> 'invalid_price' then raise; end if;
  end;

  assert (select count(*) from public.audit_log
          where actor_id = '00000000-0000-0000-0000-00000000e101') = 6, 'every change is logged';
end $$;

reset role;
select 'all admin board tests passed' as result;
rollback;
