-- =============================================================================
-- Admin board (self-serve step 13).
--
-- Admins read everything through the existing "… or admin" policies. Every
-- change an admin makes goes through one of these functions instead of a
-- direct write, so each is checked (admins only) and written to audit_log
-- with who did it and why.
-- =============================================================================

create function private.require_admin()
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'forbidden';
  end if;
  return (select auth.uid());
end;
$$;

create function private.audit(p_action text, p_invitation uuid, p_order uuid, p_details jsonb)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.audit_log (actor_id, action, invitation_id, order_id, details)
  values ((select auth.uid()), p_action, p_invitation, p_order, p_details);
$$;

-- ---------------------------------------------------------------------------
-- Numbers for the overview
-- ---------------------------------------------------------------------------

create function public.admin_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v jsonb;
begin
  perform private.require_admin();
  select jsonb_build_object(
    'customers', (select count(*) from public.profiles where role = 'couple'),
    'customers30', (select count(*) from public.profiles where role = 'couple' and created_at > now() - interval '30 days'),
    'invitations', (select count(*) from public.invitations),
    'drafts', (select count(*) from public.invitations where status = 'draft'),
    'live', (select count(*) from public.invitations where status = 'published'),
    'archived', (select count(*) from public.invitations where status = 'archived'),
    'paidInvitations', (select count(*) from public.invitations where paid_package is not null),
    'orders', (select count(*) from public.orders where status = 'paid'),
    'pendingOrders', (select count(*) from public.orders where status = 'pending'),
    'revenueKobo', (select coalesce(sum(amount_kobo), 0) from public.orders where status = 'paid'),
    'revenue30Kobo', (select coalesce(sum(amount_kobo), 0) from public.orders where status = 'paid' and paid_at > now() - interval '30 days'),
    'refundedKobo', (select coalesce(sum(amount_kobo), 0) from public.orders where status = 'refunded'),
    'replies', (select count(*) from public.rsvps),
    'byPackage', (
      select coalesce(jsonb_object_agg(package, n), '{}'::jsonb)
      from (select package, count(*) n from public.invitations where paid_package is not null group by package) t
    ),
    'byTemplate', (
      select coalesce(jsonb_object_agg(template, n), '{}'::jsonb)
      from (select template, count(*) n from public.invitations group by template) t
    ),
    'signupsByWeek', (
      select coalesce(jsonb_agg(jsonb_build_object('week', week, 'n', n) order by week), '[]'::jsonb)
      from (
        select date_trunc('week', created_at)::date as week, count(*) n
        from public.profiles
        where role = 'couple' and created_at > now() - interval '12 weeks'
        group by 1
      ) t
    )
  ) into v;
  return v;
end;
$$;

-- ---------------------------------------------------------------------------
-- Invitations
-- ---------------------------------------------------------------------------

-- Unpublish (for abuse or on request), put back live, or archive.
create function public.admin_set_invitation_status(p_invitation uuid, p_status public.invitation_status, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old public.invitations;
begin
  perform private.require_admin();
  if coalesce(trim(p_reason), '') = '' then
    raise exception 'reason_required';
  end if;
  select * into v_old from public.invitations where id = p_invitation for update;
  if not found then
    raise exception 'invitation_not_found';
  end if;
  if p_status = 'published' and (v_old.paid_package is null or v_old.content = '{}'::jsonb) then
    raise exception 'not_publishable';
  end if;
  update public.invitations
  set status = p_status,
      published_at = case when p_status = 'published' then coalesce(published_at, now()) else published_at end
  where id = p_invitation;
  perform private.audit('admin_set_status', p_invitation, null,
    jsonb_build_object('from', v_old.status, 'to', p_status, 'reason', p_reason));
end;
$$;

-- Give a package without payment (complimentary, or to fix a payment problem).
create function public.admin_grant_package(p_invitation uuid, p_package public.invitation_package, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old public.invitations;
begin
  perform private.require_admin();
  if coalesce(trim(p_reason), '') = '' then
    raise exception 'reason_required';
  end if;
  select * into v_old from public.invitations where id = p_invitation for update;
  if not found then
    raise exception 'invitation_not_found';
  end if;
  update public.invitations
  set package = p_package, paid_package = p_package
  where id = p_invitation;
  perform private.audit('admin_grant_package', p_invitation, null,
    jsonb_build_object('from', v_old.paid_package, 'to', p_package, 'reason', p_reason));
end;
$$;

-- Move the archive date (null: never archive).
create function public.admin_set_expiry(p_invitation uuid, p_expires timestamptz, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old timestamptz;
begin
  perform private.require_admin();
  select expires_at into v_old from public.invitations where id = p_invitation for update;
  if not found then
    raise exception 'invitation_not_found';
  end if;
  update public.invitations set expires_at = p_expires where id = p_invitation;
  perform private.audit('admin_set_expiry', p_invitation, null,
    jsonb_build_object('from', v_old, 'to', p_expires, 'reason', p_reason));
end;
$$;

-- ---------------------------------------------------------------------------
-- Payments
-- ---------------------------------------------------------------------------

-- Record a refund made in the Bachs dashboard. The package stays unless the
-- admin also changes it.
create function public.admin_mark_refunded(p_order uuid, p_note text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old public.orders;
begin
  perform private.require_admin();
  select * into v_old from public.orders where id = p_order for update;
  if not found then
    raise exception 'order_not_found';
  end if;
  if v_old.status <> 'paid' then
    raise exception 'not_paid';
  end if;
  update public.orders set status = 'refunded' where id = p_order;
  perform private.audit('admin_mark_refunded', v_old.invitation_id, p_order,
    jsonb_build_object('amountKobo', v_old.amount_kobo, 'note', p_note));
end;
$$;

-- ---------------------------------------------------------------------------
-- Catalogue
-- ---------------------------------------------------------------------------

create function public.admin_set_template(p_slug text, p_active boolean, p_min public.invitation_package)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old public.templates;
begin
  perform private.require_admin();
  select * into v_old from public.templates where slug = p_slug for update;
  if not found then
    raise exception 'template_not_found';
  end if;
  update public.templates set active = p_active, min_package = p_min where slug = p_slug;
  perform private.audit('admin_set_template', null, null,
    jsonb_build_object('slug', p_slug, 'active', p_active, 'minPackage', p_min,
                       'was', jsonb_build_object('active', v_old.active, 'minPackage', v_old.min_package)));
end;
$$;

create function public.admin_set_price(p_package public.invitation_package, p_price_kobo integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old integer;
begin
  perform private.require_admin();
  if p_price_kobo is null or p_price_kobo < 10000 or p_price_kobo > 100000000 then
    raise exception 'invalid_price';
  end if;
  select price_kobo into v_old from public.plans where package = p_package for update;
  if not found then
    raise exception 'plan_not_found';
  end if;
  update public.plans set price_kobo = p_price_kobo where package = p_package;
  perform private.audit('admin_set_price', null, null,
    jsonb_build_object('package', p_package, 'fromKobo', v_old, 'toKobo', p_price_kobo));
end;
$$;

-- ---------------------------------------------------------------------------
-- People and addresses
-- ---------------------------------------------------------------------------

create function public.admin_set_role(p_user uuid, p_role public.app_role)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.require_admin();
  v_old public.app_role;
begin
  if p_user = v_me then
    raise exception 'cannot_change_own_role';
  end if;
  select role into v_old from public.profiles where id = p_user for update;
  if not found then
    raise exception 'user_not_found';
  end if;
  update public.profiles set role = p_role where id = p_user;
  perform private.audit('admin_set_role', null, null,
    jsonb_build_object('user', p_user, 'from', v_old, 'to', p_role));
end;
$$;

create function public.admin_reserve_slug(p_slug text, p_reserve boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_slug text := lower(trim(p_slug));
begin
  perform private.require_admin();
  if v_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or length(v_slug) > 40 then
    raise exception 'invalid_slug';
  end if;
  if p_reserve then
    insert into public.reserved_slugs (slug) values (v_slug) on conflict do nothing;
  else
    delete from public.reserved_slugs where slug = v_slug;
  end if;
  perform private.audit(case when p_reserve then 'admin_reserve_slug' else 'admin_release_slug' end,
    null, null, jsonb_build_object('slug', v_slug));
end;
$$;

-- ---------------------------------------------------------------------------
-- Grants: signed-in users may call them; each checks for an admin itself.
-- ---------------------------------------------------------------------------

revoke execute on function private.require_admin() from public, anon, authenticated;
revoke execute on function private.audit(text, uuid, uuid, jsonb) from public, anon, authenticated;

do $$
declare
  f text;
begin
  foreach f in array array[
    'public.admin_stats()',
    'public.admin_set_invitation_status(uuid, public.invitation_status, text)',
    'public.admin_grant_package(uuid, public.invitation_package, text)',
    'public.admin_set_expiry(uuid, timestamptz, text)',
    'public.admin_mark_refunded(uuid, text)',
    'public.admin_set_template(text, boolean, public.invitation_package)',
    'public.admin_set_price(public.invitation_package, integer)',
    'public.admin_set_role(uuid, public.app_role)',
    'public.admin_reserve_slug(text, boolean)'
  ] loop
    execute format('revoke execute on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;
