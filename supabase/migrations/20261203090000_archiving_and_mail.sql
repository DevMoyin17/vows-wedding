-- =============================================================================
-- Lifecycle (self-serve step 11).
--
-- 1. Archiving: every hour, live invitations whose end date (10 days after
--    the last event, recalculated on each publish) has passed are archived.
--    Guests then see "This celebration has passed"; couples keep their
--    dashboard, replies and guest list.
-- 2. invitation_route also says when an invitation is archived (still no
--    content), so the proxy can show that page instead of "not found".
-- 3. mail_log: one row per lifecycle email, so the daily job never sends the
--    same reminder twice. Only trusted server code (service role) uses it.
-- =============================================================================

create extension if not exists pg_cron;

create function private.archive_expired()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_slugs text[];
begin
  perform set_config('vows.trusted', 'on', true);
  with done as (
    update public.invitations
    set status = 'archived'
    where status = 'published' and expires_at is not null and expires_at < now()
    returning slug
  )
  select array_agg(slug) into v_slugs from done;
  perform set_config('vows.trusted', 'off', true);

  if v_slugs is not null then
    insert into public.audit_log (action, details)
    values ('auto_archived', jsonb_build_object('slugs', to_jsonb(v_slugs)));
  end if;
  return coalesce(array_length(v_slugs, 1), 0);
end;
$$;

revoke execute on function private.archive_expired() from public, anon, authenticated;

-- every hour, at seven minutes past
select cron.schedule('vows-archive-expired', '7 * * * *', 'select private.archive_expired()');

-- the proxy's lookup: {"package": ...} when live, {"archived": true} when archived
create or replace function public.invitation_route(p_slug text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when i.status = 'published' then jsonb_build_object('package', i.package)
    else jsonb_build_object('archived', true)
  end
  from public.invitations i
  where i.slug = lower(trim(p_slug)) and i.status in ('published', 'archived');
$$;

-- lifecycle emails already sent (kind + invitation, or kind + user)
create table public.mail_log (
  id bigint generated always as identity primary key,
  kind text not null check (kind ~ '^[a-z_]{3,40}$'),
  invitation_id uuid references public.invitations (id) on delete cascade,
  user_id uuid references public.profiles (id) on delete cascade,
  sent_at timestamptz not null default now()
);
create unique index mail_log_once on public.mail_log (kind, coalesce(invitation_id, user_id));

alter table public.mail_log enable row level security;
revoke all on public.mail_log from public, anon, authenticated;
create policy "mail_log: admin read" on public.mail_log
  for select to authenticated using (private.is_admin());
grant select on public.mail_log to authenticated;
