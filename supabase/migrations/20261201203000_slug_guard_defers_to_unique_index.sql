-- =============================================================================
-- The invitation guard no longer reports an address already used by another
-- invitation: the unique index on invitations.slug does (unique_violation).
-- Checking before the insert broke INSERT ... ON CONFLICT (slug) upserts.
-- Old addresses that still redirect are checked here as before.
-- =============================================================================

create or replace function private.guard_invitation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_privileged boolean := private.is_privileged();
  v_problem text;
  v_min public.invitation_package;
begin
  -- the address
  if tg_op = 'INSERT' or new.slug is distinct from old.slug then
    v_problem := private.slug_problem(new.slug, new.id);
    -- an address used by another invitation is left to the unique index, which
    -- reports it as unique_violation and lets seed upserts (on conflict) work
    if v_problem = 'taken' and not exists (
      select 1 from public.slug_redirects
      where old_slug = new.slug and invitation_id is distinct from new.id
    ) then
      v_problem := null;
    end if;
    if v_problem is not null then
      raise exception 'slug_%', v_problem;
    end if;
  end if;

  -- the template must be available on the package
  if tg_op = 'INSERT' or new.template is distinct from old.template or new.package is distinct from old.package then
    select min_package into v_min from public.templates where slug = new.template and active;
    if v_min is null then
      raise exception 'template_unavailable';
    end if;
    if v_min > new.package then
      raise exception 'template_not_in_package';
    end if;
  end if;

  if v_privileged then
    return new;
  end if;

  -- couples from here on
  if tg_op = 'INSERT' then
    if (
      select count(*) from public.invitations
      where owner_id = (select auth.uid()) and paid_package is null
    ) >= 3 then
      raise exception 'too_many_drafts';
    end if;
    new.owner_id := (select auth.uid());
    new.status := 'draft';
    new.content := '{}'::jsonb;
    new.paid_package := null;
    new.published_at := null;
    new.expires_at := null;
    return new;
  end if;

  if new.owner_id is distinct from old.owner_id
     or new.status is distinct from old.status
     or new.content is distinct from old.content
     or new.paid_package is distinct from old.paid_package
     or new.published_at is distinct from old.published_at
     or new.expires_at is distinct from old.expires_at then
    raise exception 'forbidden_change';
  end if;

  -- a live address is changed through change_slug, which keeps the old one working
  if new.slug is distinct from old.slug and old.status <> 'draft' then
    raise exception 'slug_locked';
  end if;

  if old.paid_package is not null and new.package < old.paid_package then
    raise exception 'package_below_paid';
  end if;

  return new;
end;
$$;
