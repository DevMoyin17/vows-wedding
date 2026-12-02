-- =============================================================================
-- Self-serve rules: addresses, drafts, templates per package, guarded columns,
-- orders, the payment webhook, publishing, guest lists and media.
-- Runs inside a transaction that is always rolled back: nothing is persisted.
--
--   npx supabase db query --remote --yes --file supabase/tests/self_serve.test.sql
-- =============================================================================

begin;

-- Fixtures: a verified couple, an unverified couple, and the address "taken-one".
insert into auth.users (id, email, aud, role, email_confirmed_at)
values
  ('00000000-0000-0000-0000-00000000c101', 'verified@test.vows', 'authenticated', 'authenticated', now()),
  ('00000000-0000-0000-0000-00000000c102', 'unverified@test.vows', 'authenticated', 'authenticated', null);

insert into public.invitations (id, slug, template, owner_id, status)
values ('00000000-0000-0000-0000-0000000000b9', 'taken-one', 'royalty', '00000000-0000-0000-0000-00000000c102', 'draft');

-- Anonymous visitor (onboarding, before sign-up) ------------------------------------
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);

do $$
begin
  assert public.check_slug('ada-and-tobi') = 'available', 'a free address is available';
  assert public.check_slug('  Ada-And-Tobi ') = 'available', 'addresses are lower-cased and trimmed';
  assert public.check_slug('admin') = 'reserved', 'reserved addresses cannot be taken';
  assert public.check_slug('taken-one') = 'taken', 'an existing address is taken';
  assert public.check_slug('ab') = 'invalid', 'too short';
  assert public.check_slug('ada--tobi') = 'invalid', 'double hyphen';
  assert public.check_slug(repeat('a', 41)) = 'invalid', 'too long';

  assert (select count(*) from public.templates) >= 3, 'anon can read the templates';
  assert (select price_kobo from public.plans where package = 'essential') = 1000000, 'Essential is ₦10,000';
  assert (select price_kobo from public.plans where package = 'signature') = 2000000, 'Signature is ₦20,000';
  assert (select price_kobo from public.plans where package = 'luxe') = 3500000, 'Luxe is ₦35,000';

  begin
    perform 1 from public.orders;
    raise exception 'anon could read orders';
  exception when insufficient_privilege then null;
  end;
end $$;

-- Verified couple -------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000c101","role":"authenticated"}', true);

do $$
declare
  v_id uuid;
  v_row public.invitations;
  v_order jsonb;
begin
  -- A template above the package is refused.
  begin
    insert into public.invitations (slug, template, package, owner_id)
    values ('ada-and-tobi', 'velvet', 'essential', '00000000-0000-0000-0000-00000000c101');
    raise exception 'velvet was allowed on essential';
  exception when raise_exception then
    if sqlerrm <> 'template_not_in_package' then raise; end if;
  end;

  -- A reserved address is refused.
  begin
    insert into public.invitations (slug, template, package, owner_id)
    values ('admin', 'royalty', 'essential', '00000000-0000-0000-0000-00000000c101');
    raise exception 'a reserved address was allowed';
  exception when raise_exception then
    if sqlerrm <> 'slug_reserved' then raise; end if;
  end;

  -- Someone else's address is refused by the unique index.
  begin
    insert into public.invitations (slug, template, package, owner_id)
    values ('taken-one', 'royalty', 'essential', '00000000-0000-0000-0000-00000000c101');
    raise exception 'a taken address was allowed';
  exception when unique_violation then null;
  end;

  -- A draft: whatever the couple sends, status/content/payment are reset.
  insert into public.invitations (slug, template, package, owner_id, status, content, paid_package)
  values ('ada-and-tobi', 'royalty', 'essential', '00000000-0000-0000-0000-00000000c101',
          'published', '{"x":1}', 'luxe')
  returning * into v_row;
  v_id := v_row.id;
  assert v_row.status = 'draft', 'new invitations are drafts';
  assert v_row.content = '{}'::jsonb, 'couples cannot write published content';
  assert v_row.paid_package is null, 'couples cannot mark themselves paid';

  -- Editing the draft is allowed.
  update public.invitations
  set draft_content = '{"date":"2027-03-06T11:00:00+01:00","events":[{"start":"2027-03-06T11:00:00+01:00","end":"2027-03-06T18:00:00+01:00"}]}',
      package = 'luxe', template = 'velvet', slug = 'ada-tobi'
  where id = v_id;
  assert (select slug from public.invitations where id = v_id) = 'ada-tobi', 'a draft can change its address';

  -- Guarded columns.
  begin
    update public.invitations set status = 'published' where id = v_id;
    raise exception 'couple published without paying';
  exception when raise_exception then
    if sqlerrm <> 'forbidden_change' then raise; end if;
  end;
  begin
    update public.invitations set paid_package = 'luxe' where id = v_id;
    raise exception 'couple marked themselves paid';
  exception when raise_exception then
    if sqlerrm <> 'forbidden_change' then raise; end if;
  end;

  -- Publishing needs payment.
  begin
    perform public.publish_invitation(v_id);
    raise exception 'published without payment';
  exception when raise_exception then
    if sqlerrm <> 'payment_required' then raise; end if;
  end;

  -- An order is priced from the plans table.
  v_order := public.create_order(v_id);
  assert (v_order ->> 'amountKobo')::int = 3500000, 'Luxe costs ₦35,000';
  assert v_order ->> 'kind' = 'purchase', 'first payment is a purchase';
  assert (select count(*) from public.orders where invitation_id = v_id) = 1, 'the couple sees their order';

  -- A second "Go live" cancels the first pending order.
  v_order := public.create_order(v_id);
  assert (select count(*) from public.orders where invitation_id = v_id and status = 'pending') = 1,
    'only one pending order at a time';

  perform set_config('test.order', v_order ->> 'orderId', true);
  perform set_config('test.invitation', v_id::text, true);

  -- Couples cannot complete their own payment.
  begin
    perform private.complete_order((v_order ->> 'orderId')::uuid, 'x', 3500000, 'NGN', '{}');
    raise exception 'couple completed a payment';
  exception when insufficient_privilege then null;
  end;

  -- Guest lists: only on Luxe.
  insert into public.guests (invitation_id, name, seats_allowed) values (v_id, 'Aunt Bisi', 2);
  assert (select count(*) from public.guests where invitation_id = v_id) = 1, 'a Luxe couple adds guests';

  -- Media: own invitation only.
  insert into public.media (invitation_id, owner_id, kind, path, mime, bytes)
  values (v_id, '00000000-0000-0000-0000-00000000c101', 'photo', v_id || '/cover.webp', 'image/webp', 1000);
  begin
    insert into public.media (invitation_id, owner_id, kind, path, mime, bytes)
    values ('00000000-0000-0000-0000-0000000000b9', '00000000-0000-0000-0000-00000000c101', 'photo',
            '00000000-0000-0000-0000-0000000000b9/x.webp', 'image/webp', 1000);
    raise exception 'couple uploaded to someone else''s invitation';
  exception when insufficient_privilege then null;
  end;

  -- Profile: name yes, role no.
  update public.profiles set full_name = 'Ada' where id = '00000000-0000-0000-0000-00000000c101';
  assert (select full_name from public.profiles where id = '00000000-0000-0000-0000-00000000c101') = 'Ada',
    'a couple can edit their name';
end $$;

-- The draft limit: three unpaid invitations per couple.
do $$
begin
  insert into public.invitations (slug, template, package, owner_id)
  values ('draft-two', 'royalty', 'essential', '00000000-0000-0000-0000-00000000c101'),
         ('draft-three', 'royalty', 'essential', '00000000-0000-0000-0000-00000000c101');
  begin
    insert into public.invitations (slug, template, package, owner_id)
    values ('draft-four', 'royalty', 'essential', '00000000-0000-0000-0000-00000000c101');
    raise exception 'a fourth unpaid draft was allowed';
  exception when raise_exception then
    if sqlerrm <> 'too_many_drafts' then raise; end if;
  end;
  -- an unpaid draft can be deleted
  delete from public.invitations where slug = 'draft-three';
  assert not exists (select 1 from public.invitations where slug = 'draft-three'), 'a draft can be deleted';
end $$;

-- Unverified couple: cannot pay ----------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000c102","role":"authenticated"}', true);

do $$
begin
  begin
    perform public.create_order('00000000-0000-0000-0000-0000000000b9');
    raise exception 'an unverified couple could pay';
  exception when raise_exception then
    if sqlerrm <> 'email_not_verified' then raise; end if;
  end;
  begin
    perform public.create_order(current_setting('test.invitation')::uuid);
    raise exception 'a couple could pay for someone else''s invitation';
  exception when raise_exception then
    if sqlerrm <> 'invitation_not_found' then raise; end if;
  end;
end $$;

-- The payment webhook (service role) -------------------------------------------------
reset role;
set local role service_role;
select set_config('request.jwt.claims', '{"role":"service_role"}', true);

do $$
declare
  v_order uuid := current_setting('test.order')::uuid;
  v_inv uuid := current_setting('test.invitation')::uuid;
  v_result jsonb;
  v_row public.invitations;
begin
  -- Wrong amount: never paid.
  v_result := private.complete_order(v_order, 'bachs_wrong', 100, 'NGN', '{}');
  assert v_result ->> 'status' = 'failed', 'a wrong amount fails';
  assert (select paid_package from public.invitations where id = v_inv) is null, 'nothing unlocked';

  -- Right amount (on a fresh order).
  update public.orders set status = 'pending', provider_reference = null where id = v_order;
  v_result := private.complete_order(v_order, 'bachs_ok', 3500000, 'ngn', '{"id":"bachs_ok"}');
  assert v_result ->> 'status' = 'paid', 'the right amount pays';
  assert (v_result ->> 'published')::boolean, 'a paid draft goes live';

  select * into v_row from public.invitations where id = v_inv;
  assert v_row.paid_package = 'luxe', 'Luxe is unlocked';
  assert v_row.status = 'published', 'the invitation is live';
  assert v_row.content = v_row.draft_content, 'guests see the draft that was paid for';
  assert v_row.expires_at = '2027-03-16T18:00:00+01:00'::timestamptz, 'live until 10 days after the last event';

  -- The same webhook again changes nothing.
  v_result := private.complete_order(v_order, 'bachs_ok', 3500000, 'NGN', '{}');
  assert (v_result ->> 'alreadyPaid')::boolean, 'repeated webhooks are harmless';
  assert (select count(*) from public.audit_log where order_id = v_order and action = 'payment') = 1,
    'one payment recorded';
end $$;

-- Back to the couple: live invitation rules ---------------------------------------------
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000c101","role":"authenticated"}', true);

do $$
declare
  v_inv uuid := current_setting('test.invitation')::uuid;
begin
  -- a live address only changes through change_slug
  begin
    update public.invitations set slug = 'ada-tobi-2027' where id = v_inv;
    raise exception 'a live address changed directly';
  exception when raise_exception then
    if sqlerrm <> 'slug_locked' then raise; end if;
  end;

  perform public.change_slug(v_inv, 'ada-tobi-2027');
  assert (select slug from public.invitations where id = v_inv) = 'ada-tobi-2027', 'the address changed';
  assert exists (select 1 from public.slug_redirects where old_slug = 'ada-tobi'), 'the old address redirects';
  assert public.check_slug('ada-tobi') = 'taken', 'nobody else can take the old address';

  -- cannot drop below what was paid
  begin
    update public.invitations set package = 'essential', template = 'royalty' where id = v_inv;
    raise exception 'package dropped below what was paid';
  exception when raise_exception then
    if sqlerrm <> 'package_below_paid' then raise; end if;
  end;

  -- already paid: nothing to buy
  begin
    perform public.create_order(v_inv);
    raise exception 'charged twice';
  exception when raise_exception then
    if sqlerrm <> 'already_paid' then raise; end if;
  end;

  -- moving the wedding moves the end date when changes are published
  update public.invitations
  set draft_content = jsonb_set(draft_content, '{events,0,end}', '"2027-05-01T18:00:00+01:00"')
  where id = v_inv;
  perform public.publish_invitation(v_inv);
  assert (select expires_at from public.invitations where id = v_inv) = '2027-05-11T18:00:00+01:00'::timestamptz,
    'the end date follows the event date';

  -- a paid invitation cannot be deleted by the couple
  delete from public.invitations where id = v_inv;
  assert exists (select 1 from public.invitations where id = v_inv), 'paid invitations are kept';
end $$;

reset role;

select 'all self-serve tests passed' as result;

rollback;
