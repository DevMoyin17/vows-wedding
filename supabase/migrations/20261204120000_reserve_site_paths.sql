-- Invitations now live at vows.com.ng/<slug>, next to the site's own pages.
-- Reserve every top-level path the site uses so no address can shadow one
-- (mirrors SITE_PATHS in lib/invitation/routing.ts).

insert into public.reserved_slugs (slug) values
  ('c'), ('check-email'), ('designs'), ('forgot-password'), ('i'), ('invitation-ended'),
  ('invitation-not-found'), ('new'), ('p'), ('reset-password'), ('s'), ('icons'),
  ('favicon'), ('robots'), ('sitemap'), ('manifest'), ('opengraph-image'), ('icon'),
  ('apple-icon'), ('the-couple'), ('save-the-date'), ('our-story'), ('wedding-details'),
  ('photographs'), ('rsvp'), ('with-love')
on conflict (slug) do nothing;
