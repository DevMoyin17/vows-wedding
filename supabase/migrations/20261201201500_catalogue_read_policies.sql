-- =============================================================================
-- Anonymous visitors read the catalogue (templates, prices) without calling
-- private.is_admin(), which they may not execute. One policy per role.
-- =============================================================================

drop policy "templates: read active or admin" on public.templates;
create policy "templates: anon read active" on public.templates
  for select to anon using (active);
create policy "templates: read active or admin" on public.templates
  for select to authenticated using (active or (select private.is_admin()));

drop policy "plans: read" on public.plans;
create policy "plans: anon read active" on public.plans
  for select to anon using (active);
create policy "plans: read active or admin" on public.plans
  for select to authenticated using (active or (select private.is_admin()));
