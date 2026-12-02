-- =============================================================================
-- Lifecycle: invitations past their end date are archived (and only those);
-- the proxy lookup says "archived" without content; the job is scheduled.
-- Runs inside a transaction that is always rolled back.
-- =============================================================================

begin;

insert into auth.users (id, email, aud, role, email_confirmed_at)
values ('00000000-0000-0000-0000-00000000f101', 'life@test.vows', 'authenticated', 'authenticated', now());

insert into public.invitations (id, slug, template, package, owner_id, status, paid_package, content, expires_at)
values
  ('00000000-0000-0000-0000-0000000000f1', 'life-past', 'royalty', 'essential',
   '00000000-0000-0000-0000-00000000f101', 'published', 'essential', '{"city":"Ibadan"}', now() - interval '1 hour'),
  ('00000000-0000-0000-0000-0000000000f2', 'life-future', 'royalty', 'essential',
   '00000000-0000-0000-0000-00000000f101', 'published', 'essential', '{"city":"Ibadan"}', now() + interval '5 days');

do $$
begin
  assert private.archive_expired() >= 1, 'something was archived';
  assert (select status from public.invitations where slug = 'life-past') = 'archived', 'past invitation archived';
  assert (select status from public.invitations where slug = 'life-future') = 'published', 'future invitation untouched';
  assert exists (select 1 from public.audit_log where action = 'auto_archived'), 'archiving is logged';
  assert exists (select 1 from cron.job where jobname = 'vows-archive-expired'), 'the hourly job is scheduled';
end $$;

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
do $$
begin
  assert public.invitation_route('life-past') = '{"archived": true}'::jsonb, 'archived: no content, just the flag';
  assert (public.invitation_route('life-future') ->> 'package') = 'essential', 'live: the package';
  assert public.invitation_route('no-such-thing') is null, 'unknown: nothing';
  begin
    perform 1 from public.mail_log;
    raise exception 'anon read the mail log';
  exception when insufficient_privilege then null;
  end;
end $$;

reset role;
select 'all lifecycle tests passed' as result;
rollback;
