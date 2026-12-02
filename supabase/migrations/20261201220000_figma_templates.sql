-- =============================================================================
-- The template collection from Figma ("Moyin's Design", 04 — Templates).
--
--   Essential  royalty (Modern Royalty), garden (Garden Romance)
--   Signature  + lace (Heirloom Lace), coast (Watercolour Coast),
--                terracotta (Terracotta & Gold)
--   Luxe       + velvet (Velvet Vows), midnight (Midnight Editorial)
--
-- Ivory & Ink is retired: Modern Royalty replaces it as the classic Essential
-- design, and any invitation using it moves there.
-- =============================================================================

insert into public.templates (slug, name, min_package, sort) values
  ('royalty', 'Modern Royalty', 'essential', 10),
  ('garden', 'Garden Romance', 'essential', 20),
  ('lace', 'Heirloom Lace', 'signature', 30),
  ('coast', 'Watercolour Coast', 'signature', 40),
  ('midnight', 'Midnight Editorial', 'luxe', 70)
on conflict (slug) do update
  set name = excluded.name, min_package = excluded.min_package, sort = excluded.sort, active = true;

update public.templates set name = 'Terracotta & Gold', sort = 50 where slug = 'terracotta';
update public.templates set name = 'Velvet Vows', sort = 60 where slug = 'velvet';

update public.invitations set template = 'royalty' where template = 'ivory';
delete from public.templates where slug = 'ivory';
