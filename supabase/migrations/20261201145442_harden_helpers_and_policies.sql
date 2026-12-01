-- =============================================================================
-- Hardening after the Supabase security / performance advisors:
--
-- 1. Internal helpers move to a `private` schema that the Data API does not
--    expose, so they can never be called as /rest/v1/rpc/... endpoints.
--    (Triggers, column defaults and policies reference functions by OID, so
--    moving them does not break anything.)
-- 2. One SELECT policy per table instead of two overlapping permissive ones;
--    admin writes get their own INSERT / UPDATE / DELETE policies.
--
-- The four guest functions in public (get_invitation, get_guest,
-- submit_rsvp_personal, submit_rsvp_shared) stay callable by anon on purpose:
-- they are the guest API.
-- =============================================================================

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

alter function public.is_admin() set schema private;
alter function public.generate_guest_token() set schema private;
alter function public.handle_new_user() set schema private;
alter function public.set_updated_at() set schema private;

-- ---------------------------------------------------------------------------
-- Policies: one SELECT policy per table; explicit admin write policies.
-- ---------------------------------------------------------------------------

drop policy "profiles: read own" on public.profiles;
drop policy "profiles: admin all" on public.profiles;
create policy "profiles: read own or admin" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select private.is_admin()));
create policy "profiles: admin insert" on public.profiles
  for insert to authenticated with check ((select private.is_admin()));
create policy "profiles: admin update" on public.profiles
  for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "profiles: admin delete" on public.profiles
  for delete to authenticated using ((select private.is_admin()));

drop policy "invitations: owner read" on public.invitations;
drop policy "invitations: admin all" on public.invitations;
create policy "invitations: owner or admin read" on public.invitations
  for select to authenticated
  using (owner_id = (select auth.uid()) or (select private.is_admin()));
create policy "invitations: admin insert" on public.invitations
  for insert to authenticated with check ((select private.is_admin()));
create policy "invitations: admin update" on public.invitations
  for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "invitations: admin delete" on public.invitations
  for delete to authenticated using ((select private.is_admin()));

drop policy "guests: owner read" on public.guests;
drop policy "guests: admin all" on public.guests;
create policy "guests: owner or admin read" on public.guests
  for select to authenticated
  using (
    (select private.is_admin()) or exists (
      select 1 from public.invitations i
      where i.id = guests.invitation_id and i.owner_id = (select auth.uid())
    )
  );
create policy "guests: admin insert" on public.guests
  for insert to authenticated with check ((select private.is_admin()));
create policy "guests: admin update" on public.guests
  for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "guests: admin delete" on public.guests
  for delete to authenticated using ((select private.is_admin()));

drop policy "rsvps: owner read" on public.rsvps;
drop policy "rsvps: admin all" on public.rsvps;
create policy "rsvps: owner or admin read" on public.rsvps
  for select to authenticated
  using (
    (select private.is_admin()) or exists (
      select 1 from public.invitations i
      where i.id = rsvps.invitation_id and i.owner_id = (select auth.uid())
    )
  );
create policy "rsvps: admin insert" on public.rsvps
  for insert to authenticated with check ((select private.is_admin()));
create policy "rsvps: admin update" on public.rsvps
  for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "rsvps: admin delete" on public.rsvps
  for delete to authenticated using ((select private.is_admin()));
