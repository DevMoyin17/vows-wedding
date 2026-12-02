# VOWS: self-serve plan

**Couples create, customise, pay for and publish their own invitation, with no WhatsApp step.**

Status: all decisions agreed 2026-12-01. Steps 1–5 done, step 8 built (waiting on keys); see §14.

## 1. What changes from phase 1

| Topic                 | Phase 1           | Now                                                                 |
| --------------------- | ----------------- | ------------------------------------------------------------------- |
| Who edits invitations | VOWS admin        | The couple, in their dashboard. Admin can still step in.            |
| Payment               | WhatsApp, manual  | Online with **Bachs** (bachs.io), confirmed automatically           |
| Going live            | Admin publishes   | The couple presses "Go live" and pays                               |
| Address               | `…/i/<slug>`      | `<name>.<our .ng domain>`, chosen by the couple                     |
| Sign-in               | Email magic link  | **Email and password**                                              |
| Emails                | None              | **ZeptoMail** (Zoho)                                                |
| Template vs package   | One and the same  | **Separate**: template = look, package = features + which templates |
| WhatsApp              | The sales channel | Support, and sending invitations to guests                          |

Kept from phase 1: the guest experience, the current designs, both guest-link types, the database
and RLS foundations.

## 2. The couple's journey

```
Landing ─► 1 Pick a template ─► 2 Pick a package ─► 3 Names, date, address
        ─► 4 Create account (email + password) ─► 5 Dashboard: edit section by section
        ─► 6 Preview ─► 7 Go live = pay with Bachs ─► 8 Live at simeon-janet.vows.ng
        ─► 9 Add guests, send invitations, follow RSVPs
```

1. **Pick a template.** A gallery of every design with live demos. Each card shows the lowest
   package that includes it ("Essential and up", "Signature and up", "Luxe").
2. **Pick a package.** Essential, Signature or Luxe, with the feature list from the landing page.
   If the chosen template needs a higher package, that package is preselected and the lower ones
   explain why they are unavailable. Packages can be upgraded later (pay the difference).
3. **The basics, before any account.** Names, wedding date, and the address they want
   (`simeon-janet`) with a live "available / taken" check and suggestions.
4. **Create an account / sign in.** Email and password. The email is verified first (a link by
   email; Supabase signs nobody in until it is opened), then the couple lands in the dashboard.
   The choices from steps 1–3 are kept until then, and the draft invitation is created on the
   first sign-in. "Forgot password" by email.
5. **Dashboard editor.** A checklist of sections; which ones are editable depends on the package.
   Each section is a short form with a live phone preview. Changes autosave to a **draft**.
6. **Preview.** The real invitation with the draft content, plus a private preview link to share
   with family. It carries a "Preview" ribbon and is hidden from search engines.
7. **Go live = pay.** Nothing is paid until the couple wants to go live. "Go live" opens the Bachs
   checkout. Bachs confirms the payment to our server by signed webhook; only then is the
   invitation published.
8. **Live.** Published at its address. Email receipt and "you're live" email; share screen with
   copy link, WhatsApp share and QR code.
9. **Guests and replies**, according to the package.

After going live, edits stay in the draft until "Publish changes". Edits are free.

## 3. Templates and packages

- **Template** = the look: colours, type, decorations, opening style.
- **Package** = the price, the sections and features unlocked, and **which templates may be used**.
- Content is the same shape for every template, so switching template never loses anything.

### The collection (decided 2026-12-01, from Figma)

The designs come from the Figma file "Moyin's Design", page **04 — Templates** (six templates,
each drawn for mobile, tablet and desktop), plus Terracotta & Gold, built earlier from the couple's
reference image.

| Template           | Look                                                      | From      |
| ------------------ | --------------------------------------------------------- | --------- |
| Modern Royalty     | white satin, gold foil, square portrait in a double rule  | Essential |
| Garden Romance     | sage linen, rose gold, arched portrait                    | Essential |
| Heirloom Lace      | blush and pearls, oval portrait in a stitched lace border | Signature |
| Watercolour Coast  | sea-glass washes, silver foil, polaroid portrait          | Signature |
| Terracotta & Gold  | warm ivory, terracotta, arched portrait                   | Signature |
| Velvet Vows        | wine velvet, gold, oval gold-framed portrait              | Luxe      |
| Midnight Editorial | magazine cover, navy ink, gold foil, Playfair Display     | Luxe      |

So Essential can use 2 designs, Signature 5, Luxe all 7. Ivory & Ink is retired (Modern Royalty
replaces it). Each template has a `min_package`; templates above the couple's package show with a
lock and "Upgrade to …".

**Openings follow the package, not the template:**

| Package   | Opening                                                                      |
| --------- | ---------------------------------------------------------------------------- |
| Essential | the animated card (gatefold) in the template's colours; no envelope          |
| Signature | the animated card (gatefold) in the template's colours; no envelope          |
| Luxe      | the Three.js 3D envelope, themed per template (envelope, liner, seal, satin) |

The Figma entrance screens are references only: the envelope is never an image, it is the 3D model
(`features/guest/three/envelope/themes.ts` has a theme for every Figma template). Sections and
features still follow the package (§4), whatever the template.

**How a template is built:** `scripts/templates/make-figma-templates.cjs` generates each page
stylesheet from the token-driven terracotta one with the Figma palette (colours by role, radii,
metal foil), then appends the template's extras (`scripts/templates/extras/<slug>.css`: portrait
frame, buttons, seal and gatefold colours, type). A template also needs an entry in
`lib/invitation/templates.ts` (envelope theme, link-preview colours, screens), a row in the
`templates` table and a demo invitation for its phone screens (`scripts/capture-screens.mjs`).

**Later (polish):** closer fidelity to the Figma layouts per scene (Royalty's full-bleed couple
photo, Midnight's table of contents, Coast's postage stamp), the tablet and desktop frames, and
the per-template floral and lace artwork.

## 4. What each package unlocks

Taken from the landing-page pricing; every "Coming soon" item becomes a real feature.

### On the invitation

| Section / feature                  | Essential | Signature | Luxe |
| ---------------------------------- | :-------: | :-------: | :--: |
| Templates available                |     2     |     5     | all  |
| Couple & families, cover photo     |     ✓     |     ✓     |  ✓   |
| Date and live countdown            |     ✓     |     ✓     |  ✓   |
| Events timeline, add to calendar   |     ✓     |     ✓     |  ✓   |
| RSVP (shared link), deadline       |     ✓     |     ✓     |  ✓   |
| Animated opening (gatefold card)   |     ✓     |     ✓     |  –   |
| Our Love Story chapters + photos   |     –     |     ✓     |  ✓   |
| Gallery (full-screen)              |     –     |     ✓     |  ✓   |
| Background music                   |     –     |     ✓     |  ✓   |
| Google Maps directions per venue   |     –     |     ✓     |  ✓   |
| Dress code + colour palette        |     –     |     ✓     |  ✓   |
| Own welcome and thank-you messages |     –     |     ✓     |  ✓   |
| 3D envelope with monogram wax seal |     –     |     –     |  ✓   |
| Own colours across the invitation  |     –     |     –     |  ✓   |
| Personal guest links (name, seats) |     –     |     –     |  ✓   |

### In the dashboard (kept as priced)

| Dashboard feature                                | Essential | Signature | Luxe |
| ------------------------------------------------ | :-------: | :-------: | :--: |
| Overview: status, link, countdown, reply totals  |     ✓     |     ✓     |  ✓   |
| Share kit: link, WhatsApp share, QR code         |     ✓     |     ✓     |  ✓   |
| Who's coming: names and yes/no                   |     ✓     |     ✓     |  ✓   |
| RSVP tracking: seats, messages, filters          |     –     |     ✓     |  ✓   |
| Guest list: add, CSV import, groups, seat limits |     –     |     –     |  ✓   |
| Send each guest their invitation on WhatsApp     |     –     |     –     |  ✓   |
| Attendance report download                       |     –     |     –     |  ✓   |
| Priority support (WhatsApp chat with the team)   |     –     |     –     |  ✓   |

Locked items stay visible with "Upgrade to …". All limits are enforced on the server.

## 5. The dashboard

Tailwind, mobile first.

```
/dashboard                          Overview
/dashboard/[id]/edit                Editor: template picker, section checklist, live preview
/dashboard/[id]/edit/[section]      One section's form
/dashboard/[id]/guests              Guest list, import, personal links          (Luxe)
/dashboard/[id]/send                Send invitations on WhatsApp                (Luxe)
/dashboard/[id]/rsvps               Replies (detail depends on package)
/dashboard/[id]/settings            Address, wedding date, RSVP deadline, seat cap, delete
/dashboard/[id]/billing             Package, receipts, upgrade
/dashboard/account                  Email, name, password
```

**Editor.** One form per section, built from the existing Zod content schema. Drafts may be
incomplete; going live requires the full schema, and the checklist shows what is missing. The
preview renders the real invitation components with the draft, in a phone frame. The template can be
switched at any time within the package.

**Media.** Upload, crop, compress in the browser, store in Supabase Storage. Limits per package
(gallery: Signature 4, Luxe unlimited). Music: a small licensed library or the couple's own
song (Signature and up).

**Colours (Luxe).** Curated palettes per template plus a custom accent, checked for contrast.

**Sending invitations.** For each guest, a button opens WhatsApp with their personal link and a
message already typed; the couple presses Send. The guest is marked "sent". No WhatsApp Business
API for now.

**Guest list (Luxe).** Add one by one or import CSV / a pasted list (name, phone, group, seats).
Personal links are created automatically; duplicate phones are flagged. The shared link stays for
everyone else.

## 6. Addresses on the .ng domain

- Each invitation lives at `<name>.<domain>.ng`, for example `simeon-janet.vows.ng`.
- The marketing site and dashboard live on the main domain (`vows.ng`, `vows.ng/dashboard`).
- Wildcard subdomains on Vercel need the domain's nameservers pointed at Vercel. `.ng` registrars
  allow custom nameservers, so this works; it is set up once.
- `proxy.ts` reads the host name and serves that invitation. `/i/<name>` keeps working and
  redirects to the subdomain.
- Rules: 3–40 characters, lowercase letters, numbers and hyphens; a reserved list (`www`, `app`,
  `admin`, `api`, `mail`, `vows`…); live availability check. Free to change before going live;
  after that, an old name keeps redirecting so sent links never break.
- Later: custom domains as a paid add-on.

## 7. Payments with Bachs

Bachs offers a hosted checkout (redirect or popup), cards, bank transfer, mobile money and
stablecoins, and signed webhooks for payments and refunds.

- Flow: "Go live" → server creates a pending order with the price from our database → Bachs
  checkout → Bachs webhook → we verify the signature, the amount and the currency → order paid →
  package unlocked → invitation published → receipt email. The return page (`/pay/return`) and the
  webhook both settle the order the same way: our server asks Bachs for the checkout session and
  only a fully paid session completes the order. Neither trusts what the browser or the event says.
- A daily job re-checks orders still pending with the Bachs API, in case a webhook was missed.
- Upgrades after going live: pay the difference (Essential → Luxe = ₦25,000).
- Prices live in a `plans` table read by the landing page, checkout and receipts.
- Refunds from the admin dashboard.
- Before building: a Bachs merchant account with sandbox keys, and their API documentation (create
  payment, webhook signature, verify payment, refund, settlement in naira).

## 8. Accounts (email and password)

- Supabase Auth with email + password. Minimum length and a leaked-password check.
- Email verification required before the first sign-in (Supabase "confirm email" setting);
  onboarding choices are kept in the browser until then, so nothing is lost.
- Password reset and email change by email.
- All auth emails sent through ZeptoMail (configured as Supabase's SMTP) with VOWS-branded
  templates.
- Sign-in attempts are rate limited.

## 9. Emails (ZeptoMail)

Sent from our `.ng` domain (SPF, DKIM and DMARC set up when the domain is bought):

- Verify email, reset password, email changed
- Welcome, with a link back to the draft
- Draft not finished (one reminder after a few days)
- Payment receipt; "you're live" with the link and QR code
- RSVP updates (each reply or a daily summary, the couple chooses)
- RSVP deadline reminder to the couple
- Before the invitation is archived (see §10)

## 10. How long an invitation stays live

- An invitation stays live until **10 days after the last event date**, then it is archived:
  guests see a short "This celebration has passed" page; the couple keeps their dashboard, replies
  and downloads.
- The couple can edit the event date at any time (weddings move), with no limit, and the end date
  moves with it. `expires_at` is recalculated on every publish.
- The couple gets an email 3 days before archiving.
- Admin can see invitations whose date has moved more than once, in case it is ever abused.

## 11. Admin dashboard

Admins support and oversee; they no longer build invitations.

- **Customers:** search, view, contact.
- **Invitations:** status, package, template, address; open the editor on the couple's behalf;
  unpublish for abuse.
- **Payments:** orders, webhook log, refunds.
- **Templates and prices:** turn templates on/off, set `min_package`, edit prices.
- **Analytics:** sign-ups, drafts, paid, revenue, conversion from draft to paid.

## 12. Data model changes

| Change                         | Details                                                                                                                                                                                                                                                                       |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `invitations`                  | add `template`; `slug` stays and is the address (3–40 characters); `draft_content` (jsonb, may be incomplete); `content` = published version; `status` `draft` \| `live` \| `archived`; `paid_package`; `published_at`; `expires_at`; `owner_id` required for new invitations |
| `templates` (new)              | `slug`, `name`, `min_package`, `active`, `sort`                                                                                                                                                                                                                               |
| `plans` (new)                  | `package`, `price_kobo`, `active`                                                                                                                                                                                                                                             |
| `orders` (new)                 | `invitation_id`, `user_id`, `package`, `amount_kobo`, `kind` (`purchase` \| `upgrade`), `status`, `bachs_reference`, `paid_at`, webhook payload                                                                                                                               |
| `media` (new) + Storage bucket | one row per photo/song: owner, invitation, path, size, dimensions                                                                                                                                                                                                             |
| `guests`                       | add `sent_at`                                                                                                                                                                                                                                                                 |
| `subdomain_redirects` (new)    | old names that still redirect                                                                                                                                                                                                                                                 |
| `reserved_subdomains` (new)    | names nobody can take                                                                                                                                                                                                                                                         |
| `audit_log` (new)              | admin actions, publishes, payments                                                                                                                                                                                                                                            |

RLS: a couple reads and writes only their own invitations, guests, replies and media. Only server
code (webhook, publish) changes `status`, `paid_package`, `content` and `expires_at`. Template and
section choices are checked against the package in the database as well as in the app.

## 13. Landing page changes

- Main buttons go to the template gallery ("Create your invitation"); `/start` (the WhatsApp form)
  is replaced by onboarding.
- "Ready in 3–5 days" becomes "Ready in minutes; pay when you go live".
- "How it works": choose a design → choose a package → personalise → go live.
- Templates section shows the designs with "Essential and up" / "Signature and up" / "Luxe";
  pricing becomes a package table with "2 designs / 5 designs / all 7 designs".
- "Coming soon" tags removed as features ship; FAQ updated (payment, editing after going live,
  upgrades, refunds, how long it stays online). WhatsApp stays as "Questions? Chat with us".

## 14. Order of work

| Step | What                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0    | Finish phase 1 (e2e tests, Vercel preview). Buy the .ng domain, point it at Vercel, set up ZeptoMail sending (placeholders `ROOT_DOMAIN`, `ZEPTOMAIL_TOKEN`, `MAIL_FROM` until then). Bachs sandbox key: in `.env.local` as `BACHS_SECRET_KEY`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| 1 ✓  | Data model: migrations, RLS, types; `templates` and `plans` tables; template column back. Done 2026-12-01 (`20261201200000_self_serve_schema.sql` + two fixes; tests in `supabase/tests/self_serve.test.sql`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| 2 ✓  | Accounts: email + password sign-up/in, verification, reset, protected `/dashboard` and `/admin`. Done 2026-12-01. ZeptoMail as Supabase SMTP waits for the domain; Supabase's built-in sender is used meanwhile (a few emails per hour).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| 3 ✓  | Onboarding: package → design → names/date/address → account → draft created. Done 2026-12-01 (package first; it decides which designs are shown).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| 4 ✓  | Editor I: dashboard shell, checklist, every section, save + live preview. Done 2026-12-01.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| 5 ✓  | Media: Storage uploads, compression to WebP in the browser, gallery limits by package, music. Done 2026-12-01 (no cropping yet).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| 6 ✓  | Editor II: package-gated sections, curated colours (any colour on Luxe), locks. Done 2026-12-01; upgrades are paid from the Go live panel.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| 7 ✓  | Preview and publish: private preview link (`/p/<token>`, replies off, can be switched off; `20261202140000_preview_links.sql`), publish/republish, cache revalidation. Done 2026-12-02.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| 8 ◐  | Payments: Bachs checkout, return page, signed webhook, upgrades (pay the difference). Built 2026-12-02 and checked against the sandbox up to checkout creation. To finish: `SUPABASE_SERVICE_ROLE_KEY`, `BACHS_WEBHOOK_SECRET` (webhook at `/api/webhooks/bachs`), a public `NEXT_PUBLIC_SITE_URL` (Bachs refuses localhost), the daily re-check job and receipts.                                                                                                                                                                                                                                                                                                                                                                                   |
| 9 ◐  | Subdomains: host routing, wildcard domain, redirects, share kit + QR. Host routing and redirects built 2026-12-02 (`proxy.ts`, `lib/invitation/hosts.ts`, internal `/s/<slug>`), switched on by `ROOT_DOMAIN`; tested locally with a pretend domain. To finish: buy the domain, add `*.<domain>` to Vercel, set `ROOT_DOMAIN`. Share kit (link, WhatsApp message, QR to view and download as PNG) done 2026-12-02.                                                                                                                                                                                                                                                                                                                                   |
| 10 ✓ | Guests and RSVPs: replies view by package, guest list, import, personal links, WhatsApp links, reports. Done 2026-12-02 (`/dashboard/<id>/guests`): totals for all; seats, notes and filters from Signature; Luxe guest list (add, paste a list, seats, groups), WhatsApp send per guest, CSV attendance report. Tested end to end on staging.                                                                                                                                                                                                                                                                                                                                                                                                       |
| 11 ✓ | Emails and lifecycle: reminders, RSVP updates, archiving 10 days after the event. Done 2026-12-03: hourly archiving in the database (pg_cron) with a "This celebration has passed" page (410); emails through ZeptoMail (`lib/mail`, logged to the server until `ZEPTOMAIL_TOKEN`/`MAIL_FROM` exist): welcome, receipt + "you're live", each reply to the couple, and a daily job (`/api/cron/daily`, Vercel Cron with `CRON_SECRET`) for the draft reminder, RSVP deadline reminder and "archived soon" (each sent once, `mail_log`). Reply/receipt/daily emails need `SUPABASE_SERVICE_ROLE_KEY`. Not yet: a per-couple choice of each reply vs a daily summary; verify/reset emails switch to ZeptoMail via Supabase SMTP once the domain exists. |
| 12   | Two new templates (one Essential, one Signature).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| 13 ✓ | Admin dashboard. Done 2026-12-02 (`/admin`): overview (revenue, orders, customers, conversion, sign-ups by week, packages and designs), customers (search, detail, email, admin access), invitations (filters; open in the editor; unpublish / back live / archive with a reason; give a package; archive date), payments (filters, mark refunded), designs and prices, reserved addresses, activity log. Every change goes through an `admin_*` database function that checks for an admin and writes `audit_log` (`20261202180000_admin_board.sql`, tests in `admin_board.test.sql`). Make the first admin by hand: `update profiles set role = 'admin' where email = '…'`.                                                                        |
| 14 ◐ | Landing page and legal updates (privacy covers guests' phone numbers under the Nigeria Data Protection Act); launch. Landing and legal done 2026-12-02: "Create your invitation" → `/new`, "Ready in minutes · Pay when you go live", package-first how-it-works, prices read from the database, no "Coming soon" tags, FAQ for self-serve (payment, editing, upgrades, refunds, archiving); full privacy policy (NDPA, guests' data) and terms (payments, refunds, content, archiving). Before launch: have a lawyer review both, then the launch itself (domain, keys, production).                                                                                                                                                                |

Steps 1–7 give a product that works end to end with payment switched off; 8–9 make it sellable;
10–14 complete what the pricing promises. Step 12 can run in parallel with any other step.

## 15. Decisions

| #   | Topic                      | Decision                                                                           |
| --- | -------------------------- | ---------------------------------------------------------------------------------- |
| D1  | Template vs package        | Separate. Essential: 2 templates, Signature: 4, Luxe: all; Luxe gets every feature |
| D2  | Guest list, send to guests | Luxe only, as priced                                                               |
| D3  | Domain                     | A .ng domain (being bought)                                                        |
| D4  | Payments                   | Bachs (bachs.io)                                                                   |
| D5  | When to pay                | When the couple goes live                                                          |
| D6  | Email                      | ZeptoMail by Zoho                                                                  |
| D7  | How long it stays live     | 10 days after the event; the event date can be edited with no limit                |
| D8  | Sign-in                    | Email and password                                                                 |
| D9  | Sending invitations        | WhatsApp links                                                                     |

All decisions agreed.

## Definition of done

- A new couple can go from the landing page to a live invitation at their own address without
  talking to anyone.
- Templates, sections and dashboard features match the package, enforced on the server.
- Only a verified Bachs webhook publishes; abandoned or failed payments never do.
- Draft edits never change the live invitation until "Publish changes".
- Invitations archive automatically after the event; the couple keeps their data.
- Couples see only their own data; guests see only their own reply.
- Simeon & Janet's invitation keeps working throughout.
