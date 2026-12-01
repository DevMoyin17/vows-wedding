# VOWS rebuild — Phase 1

**Next.js platform, with Simeon & Janet as the first database-driven invitation.**

## Product structure (target)

```
VOWS
├── Guest Experience     invitation, love story, details, gallery, RSVP
├── Couple Dashboard     overview, invitation editor, guest mgmt, RSVP mgmt, settings
└── Admin Dashboard      customers, invitations, templates, analytics
```

## Decisions

| Topic                  | Decision                                                                                                                                                                                                   |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Who edits invitations  | Admin (VOWS team). Couples get dashboards for guests/RSVPs later.                                                                                                                                          |
| Payments               | Stay on WhatsApp for now.                                                                                                                                                                                  |
| Couple sign-in         | Email (Supabase Auth magic link).                                                                                                                                                                          |
| Guest links            | **Both**: one shared link per invitation (guest types name + phone; reply keyed by phone; seat cap default **2**) and personal per-guest links `?g=<token>` (name prefilled, seats fixed, reply editable). |
| Backward compatibility | None needed — no guest links have been sent.                                                                                                                                                               |
| Stack                  | Next.js App Router + TypeScript on Vercel, Supabase (CLI migrations + generated types), Zod, Tailwind (dashboards only), Vitest + Playwright, ESLint + Prettier.                                           |
| Environments           | `vows-staging` Supabase project for development/CI; current project becomes production at cutover.                                                                                                         |

## Goal

Build the foundation and port the guest experience so it renders **any published invitation from
the database**, with both guest-link types and per-couple WhatsApp previews. At the end of phase 1
the new app replaces the current site.

**Out of scope:** admin dashboard + sign-in (phase 2), couple dashboard (phase 3), uploads, new
templates, analytics, online payments. Until phase 2, invitations and guests are created via the
seed script or the Supabase table editor.

## 1. Project layout

```
app/
  layout.tsx                      root: next/font (Cormorant Garamond, DM Sans, Great Vibes)
  (marketing)/                    landing, /start, /privacy, /terms (existing CSS, ported as-is)
  i/[slug]/
    page.tsx                      the envelope (/i/<slug>)
    [section]/page.tsx            a section (/i/<slug>/<section>)
    invitation-route.tsx          shared: load invitation (+ guest if ?g=) → <InvitationExperience>
    preview.png/route.tsx         per-couple link-preview image
    not-found.tsx
  invitation-not-found/           target of the proxy's 404 rewrite
  admin/  dashboard/              placeholders (phases 2–3), Tailwind layouts
features/
  guest/       scenes/, components/, three/, styles/   (ported from src/)
  marketing/
lib/
  supabase/    server.ts, browser.ts, database.types.ts (generated)
  invitation/  schema.ts (Zod), normalize.ts, dates.ts, packages.ts, templates.ts
  phone.ts  routes.ts
supabase/
  config.toml  migrations/  seed.sql
tests/
  unit/  e2e/
```

Tailwind's preflight is loaded only by the `admin` and `dashboard` layouts. Guest and marketing
routes load only their own CSS, so the invitation's look cannot drift. Screenshot tests guard this.

## 2. Database (`supabase/migrations/`)

| Table         | Columns                                                                                                                                                                                                                                           |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `profiles`    | `id` (auth user), `email`, `full_name`, `role` (`couple` \| `admin`)                                                                                                                                                                              |
| `invitations` | `id`, `slug` unique, `owner_id` → profiles (nullable), `template`, `package` (`essential` \| `signature` \| `luxe`), `status` (`draft` \| `published` \| `archived`), `content` jsonb, `rsvp_deadline`, `shared_seat_cap` (default 2), timestamps |
| `guests`      | `id`, `invitation_id`, `name`, `phone`, `group_label`, `seats_allowed`, `token` (short random, unique), timestamps                                                                                                                                |
| `rsvps`       | `id`, `invitation_id`, `guest_id` (null for shared link), `name`, `phone`, `phone_normalized` (E.164), `choice`, `attending_count`, `note`, `source` (`personal` \| `shared`), timestamps                                                         |

- Unique reply per `(invitation_id, guest_id)`; unique per `(invitation_id, phone_normalized)` for
  shared-link replies.
- RLS on every table; `anon` has no direct table access.
- Guest RPCs (security definer):
  - `get_invitation(slug)` — published only.
  - `get_guest(slug, token)` — name, seat limit, existing reply.
  - `submit_rsvp_personal(slug, token, choice, count, note)` — `count ≤ seats_allowed`.
  - `submit_rsvp_shared(slug, name, phone, choice, count, note)` — upsert by phone, `count ≤ shared_seat_cap`, never returns other replies.
- `is_admin()` helper and admin/couple read policies, ready for phases 2–3.
- `supabase gen types` → `lib/supabase/database.types.ts`.
- `seed.sql`: Simeon & Janet (published) and test guests (staging only).

## 3. Invitation content

- Zod schema in `lib/invitation/schema.ts`, shaped on the current `wedding.js`; reused later by the
  admin editor.
- Date strings derived from one `dateISO` + timezone; RSVP-by text derived from `rsvp_deadline`.
- Former hardcoded values become fields: monogram, WhatsApp contact, image alt text.
- `packages.ts`: package → features (`story`, `gallery`, `music`, `personalLinks`, …).
- `templates.ts`: template → CSS scope class + 3D envelope theme. First template: `emerald`.

## 4. Guest experience port

- Port scenes, components, `three/` and the `tokens` / `base` / `scenes` / `invitation-emerald`
  CSS to TSX with typed props.
- Invitation data is passed from the server page; no global `wedding` import.
- 3D envelope is client-only and is the only opening (the image-based envelope and its fallback were retired). Devices without WebGL2 get the same entrance page without the envelope; the button opens the invitation directly.
- Section URLs via `[section]` (two routes, not a catch-all, so `preview.png` resolves); the existing scroll-spy / history behaviour runs inside the
  client component.
- Photos use `next/image` (replaces the photo manifest and fixes the local `srcSet` bug).
- Dropped: dead code (`VButton`, `LaceCard`, `FloralEdge`, `useBreakpoint`, `placeUrl`,
  `DEMO_GUEST`, unused motion exports and CSS), the hand-written router, the photo manifest.

## 5. Guest page

- Server fetch by slug. `proxy.ts` answers unknown or unpublished invitations and sections with a real 404 before streaming (with Cache Components the page itself always starts with a 200); the page keeps a not-found safety net.
- Cached and tagged per invitation (phase 2 admin saves will revalidate).
- `generateMetadata` + `/i/<slug>/preview.png`: couple names, date and photo in link previews, on every page of the invitation.
- `?g=token` resolved on the server, so the personalised greeting renders immediately.

## 6. RSVP

- Next.js server actions call the RPCs — no `supabase-js` in the guest browser bundle.
- Personal link: name locked, seats ≤ `seats_allowed`, reply editable.
- Shared link: name + phone, seats ≤ 2 (configurable), upsert by phone.
- Keep current validation, sending state, failure toast, success / already / closed states.

## 7. Marketing

Port landing, `/start`, privacy and terms with their current CSS. Live-invitation links use a
`DEMO_SLUG` constant.

## 8. Quality

- ESLint, Prettier, strict TypeScript.
- Vitest: schema, phone normalisation, date formatting, routes, package features.
- Playwright: 3D envelope, section navigation, personal RSVP, shared RSVP, not-found,
  screenshot comparison with the current site.
- CI: lint → typecheck → unit → build → e2e against staging.

## 9. Order of work

1. `rebuild` branch, Next.js scaffold, Tailwind, lint/format, test tooling, CI.
2. Supabase CLI linked to staging; migrations, generated types, seed.
3. Invitation schema and helpers, with unit tests.
4. Port the guest experience (seed data first).
5. Guest route: database fetch, not-found, previews, guest tokens.
6. RSVP server actions for both link types.
7. Package features and templates from data.
8. Port marketing pages.
9. E2E, screenshot parity, performance check, Vercel preview for review.
10. Cutover: apply migrations to production, rename old `rsvps` to `rsvps_legacy`, merge to `main`.

## Definition of done

- `/i/simeon-janet` matches the current site visually and in motion, on mobile and desktop.
- WhatsApp link preview shows the couple's names, date and photo.
- A second invitation inserted on staging renders with its own content, template and features.
- Personal link greets the guest and enforces seats; shared link takes name + phone, caps at 2 and
  does not duplicate.
- Anonymous users cannot read guest or reply data.
- CI green; Lighthouse performance no worse than the current site.
