-- =============================================================================
-- Private preview links: only the owner can create or stop a link; anyone
-- holding a live link sees the draft; nobody reads the tokens directly.
-- Runs inside a transaction that is always rolled back.
--
--   npx supabase db query --remote --yes --file supabase/tests/preview_links.test.sql
-- =============================================================================

begin;

insert into auth.users (id, email, aud, role, email_confirmed_at)
values
  ('00000000-0000-0000-0000-00000000d101', 'owner@test.vows', 'authenticated', 'authenticated', now()),
  ('00000000-0000-0000-0000-00000000d102', 'other@test.vows', 'authenticated', 'authenticated', now());

insert into public.invitations (id, slug, template, owner_id, status, draft_content)
values ('00000000-0000-0000-0000-0000000000d9', 'preview-link-test', 'royalty',
        '00000000-0000-0000-0000-00000000d101', 'draft', '{"city":"Ibadan"}');

create temp table t_token (token text) on commit drop;
grant all on t_token to anon, authenticated;

-- someone else cannot share or read it
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000d102","role":"authenticated"}', true);
do $$
begin
  begin
    perform public.share_preview('00000000-0000-0000-0000-0000000000d9');
    raise exception 'a stranger created a link';
  exception when raise_exception then
    if sqlerrm <> 'invitation_not_found' then raise; end if;
  end;
  assert public.preview_token('00000000-0000-0000-0000-0000000000d9') is null, 'a stranger cannot see the link';
end $$;

-- the owner creates one link and gets the same one back
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000d101","role":"authenticated"}', true);
do $$
declare
  v_token text := public.share_preview('00000000-0000-0000-0000-0000000000d9');
begin
  assert v_token ~ '^[a-f0-9]{32}$', 'the token is 128 random bits';
  assert public.share_preview('00000000-0000-0000-0000-0000000000d9') = v_token, 'sharing again keeps the link';
  assert public.preview_token('00000000-0000-0000-0000-0000000000d9') = v_token, 'the owner sees the link';
  begin
    perform 1 from public.invitation_shares;
    raise exception 'tokens are readable';
  exception when insufficient_privilege then null;
  end;
  insert into t_token values (v_token);
end $$;

-- anyone with the link sees the draft; a wrong token sees nothing
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
do $$
declare
  v_token text := (select token from t_token);
begin
  assert (public.preview_by_token(v_token) ->> 'slug') = 'preview-link-test', 'the link shows the draft';
  assert (public.preview_by_token(v_token) -> 'content' ->> 'city') = 'Ibadan', 'with the draft content';
  assert public.preview_by_token(repeat('0', 32)) is null, 'an unknown token shows nothing';
  assert public.preview_by_token('not a token') is null, 'a malformed token shows nothing';
  begin
    perform public.share_preview('00000000-0000-0000-0000-0000000000d9');
    raise exception 'anon created a link';
  exception when insufficient_privilege then null;
  end;
end $$;

-- switching it off stops the link
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000d101","role":"authenticated"}', true);
select public.stop_sharing_preview('00000000-0000-0000-0000-0000000000d9');
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
do $$
begin
  assert public.preview_by_token((select token from t_token)) is null, 'a switched-off link shows nothing';
end $$;

reset role;
select 'all preview link tests passed' as result;
rollback;
