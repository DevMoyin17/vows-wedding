-- =============================================================================
-- Self-serve (docs/self-serve-plan.md, step 1)
--
-- Couples now create, edit, pay for and publish their own invitations.
--
--   templates            the designs; each one is available from a minimum package
--   plans                the price of each package (one source for every page)
--   invitations          + template, draft_content, paid_package, expires_at;
--                        couples may insert and update their own (guarded below)
--   orders               payments (Bachs); created by create_order, completed by
--                        the payment webhook through private.complete_order
--   media                photos and songs uploaded by couples (+ storage bucket)
--   guests               + sent_at; couples manage their own on Luxe
--   reserved_slugs       addresses nobody can take
--   slug_redirects       old addresses of live invitations keep working
--   audit_log            publishes and payments, for admins
--
-- `slug` is the invitation's address: <slug>.<domain> once the domain exists,
-- /i/<slug> until then. `content` is what guests see; `draft_content` is what
-- the couple edits. Only publish copies one to the other.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------

create type public.order_status as enum ('pending', 'paid', 'failed', 'cancelled', 'refunded');
create type public.order_kind as enum ('purchase', 'upgrade');
create type public.media_kind as enum ('photo', 'audio');

-- ---------------------------------------------------------------------------
-- templates
-- ---------------------------------------------------------------------------

create table public.templates (
  slug text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (length(trim(name)) between 1 and 60),
  -- the lowest package that may use this template (Luxe can use every template)
  min_package public.invitation_package not null,
  active boolean not null default true,
  sort smallint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger templates_set_updated_at
  before update on public.templates
  for each row execute function private.set_updated_at();

-- Essential: 2 templates, Signature: 4, Luxe: all. Two designs are still to be
-- built (one Essential, one Signature); they are added here when they exist.
insert into public.templates (slug, name, min_package, sort) values
  ('ivory', 'Ivory & Ink', 'essential', 10),
  ('terracotta', 'Terracotta & Gold', 'signature', 30),
  ('velvet', 'Velvet & Gold', 'luxe', 50);

-- ---------------------------------------------------------------------------
-- plans
-- ---------------------------------------------------------------------------

create table public.plans (
  package public.invitation_package primary key,
  price_kobo integer not null check (price_kobo > 0),
  active boolean not null default true,
  updated_at timestamptz not null default now()
);

create trigger plans_set_updated_at
  before update on public.plans
  for each row execute function private.set_updated_at();

insert into public.plans (package, price_kobo) values
  ('essential', 1000000),
  ('signature', 2000000),
  ('luxe', 3500000);

-- ---------------------------------------------------------------------------
-- Addresses
-- ---------------------------------------------------------------------------

create table public.reserved_slugs (
  slug text primary key
);

insert into public.reserved_slugs (slug) values
  ('www'), ('app'), ('api'), ('admin'), ('dashboard'), ('mail'), ('email'), ('smtp'),
  ('ftp'), ('cdn'), ('static'), ('assets'), ('img'), ('images'), ('media'), ('files'),
  ('help'), ('support'), ('status'), ('blog'), ('docs'), ('dev'), ('staging'), ('test'),
  ('demo'), ('preview'), ('auth'), ('login'), ('signin'), ('signup'), ('account'),
  ('billing'), ('pay'), ('payment'), ('payments'), ('checkout'), ('vows'), ('team'),
  ('about'), ('contact'), ('privacy'), ('terms'), ('legal'), ('security'), ('root'),
  ('webhook'), ('webhooks'), ('invitation'), ('invitations'), ('templates'), ('start');

create table public.slug_redirects (
  old_slug text primary key,
  invitation_id uuid not null references public.invitations (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index slug_redirects_invitation_idx on public.slug_redirects (invitation_id);

-- ---------------------------------------------------------------------------
-- invitations
-- ---------------------------------------------------------------------------

alter table public.invitations
  add column template text references public.templates (slug) on update cascade,
  add column draft_content jsonb not null default '{}'::jsonb
    check (jsonb_typeof(draft_content) = 'object'),
  add column paid_package public.invitation_package,
  add column expires_at timestamptz;

-- existing invitations (Simeon & Janet and the demos) keep their look and are paid
update public.invitations
set template = case slug
      when 'demo-essential' then 'ivory'
      when 'demo-signature' then 'terracotta'
      else 'velvet'
    end,
    draft_content = content,
    paid_package = case when status = 'published' then package end;

alter table public.invitations alter column template set not null;
create index invitations_template_idx on public.invitations (template);

-- addresses: 3-40 characters, lowercase letters, numbers and single hyphens
alter table public.invitations drop constraint invitations_slug_check;
alter table public.invitations add constraint invitations_slug_check
  check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) between 3 and 40);

-- ---------------------------------------------------------------------------
-- guests
-- ---------------------------------------------------------------------------

alter table public.guests add column sent_at timestamptz;

-- ---------------------------------------------------------------------------
-- orders
-- ---------------------------------------------------------------------------

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  -- kept when a draft is deleted, so the payment history survives
  invitation_id uuid references public.invitations (id) on delete set null,
  user_id uuid references public.profiles (id) on delete set null,
  package public.invitation_package not null,
  kind public.order_kind not null,
  amount_kobo integer not null check (amount_kobo > 0),
  currency text not null default 'NGN' check (currency = 'NGN'),
  status public.order_status not null default 'pending',
  provider text not null default 'bachs',
  -- the payment provider's own id for the transaction, set when it completes
  provider_reference text unique,
  provider_payload jsonb,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index orders_invitation_idx on public.orders (invitation_id);
create index orders_user_idx on public.orders (user_id);
create index orders_pending_idx on public.orders (created_at) where status = 'pending';

create trigger orders_set_updated_at
  before update on public.orders
  for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------------
-- media
-- ---------------------------------------------------------------------------

create table public.media (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations (id) on delete cascade,
  owner_id uuid not null references public.profiles (id) on delete cascade,
  kind public.media_kind not null,
  -- path inside the invitation-media bucket: <invitation_id>/<file>
  path text not null unique,
  mime text not null,
  bytes integer not null check (bytes between 1 and 15728640),
  width integer check (width is null or width > 0),
  height integer check (height is null or height > 0),
  created_at timestamptz not null default now()
);

create index media_invitation_idx on public.media (invitation_id);
create index media_owner_idx on public.media (owner_id);

-- ---------------------------------------------------------------------------
-- audit_log
-- ---------------------------------------------------------------------------

create table public.audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null,
  invitation_id uuid references public.invitations (id) on delete set null,
  order_id uuid references public.orders (id) on delete set null,
  details jsonb,
  created_at timestamptz not null default now()
);

create index audit_log_invitation_idx on public.audit_log (invitation_id);
create index audit_log_order_idx on public.audit_log (order_id);
create index audit_log_actor_idx on public.audit_log (actor_id);

-- ---------------------------------------------------------------------------
-- Helpers (private: not reachable through the API)
-- ---------------------------------------------------------------------------

-- Who is making this request: 'authenticated', 'service_role', 'anon', or
-- 'postgres' for direct connections (migrations, seeds, the SQL editor).
create function private.request_role()
returns text
language sql
stable
set search_path = ''
as $$
  select coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role', 'postgres');
$$;

-- True when the request is trusted server code or an admin, who may change
-- anything; false for couples, whose writes are guarded. The couple API
-- functions below switch on vows.trusted for the one update they make.
create function private.is_privileged()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.request_role() in ('service_role', 'postgres')
      or coalesce(current_setting('vows.trusted', true), '') = 'on'
      or private.is_admin();
$$;

create function private.owns_invitation(p_invitation uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.invitations
    where id = p_invitation and owner_id = (select auth.uid())
  );
$$;

-- Guest lists are a Luxe feature.
create function private.owns_luxe_invitation(p_invitation uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.invitations
    where id = p_invitation and owner_id = (select auth.uid()) and package = 'luxe'
  );
$$;

-- Why an address cannot be used, or null when it can. p_invitation is the
-- invitation asking (its own current address and old addresses are fine).
create function private.slug_problem(p_slug text, p_invitation uuid default null)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when p_slug is null
      or p_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$'
      or length(p_slug) not between 3 and 40 then 'invalid'
    when exists (select 1 from public.reserved_slugs where slug = p_slug) then 'reserved'
    when exists (
      select 1 from public.invitations
      where slug = p_slug and id is distinct from p_invitation
    ) then 'taken'
    when exists (
      select 1 from public.slug_redirects
      where old_slug = p_slug and invitation_id is distinct from p_invitation
    ) then 'taken'
    else null
  end;
$$;

-- The moment an invitation stops being live: 10 days after its last event
-- (or after the wedding date when no event has a time).
create function private.expiry_for(p_content jsonb)
returns timestamptz
language sql
immutable
set search_path = ''
as $$
  select coalesce(
    (
      select max(coalesce(e ->> 'end', e ->> 'start')::timestamptz)
      from jsonb_array_elements(
        case when jsonb_typeof(p_content -> 'events') = 'array' then p_content -> 'events' else '[]'::jsonb end
      ) as e
      where e ? 'start'
    ),
    (p_content ->> 'date')::timestamptz
  ) + interval '10 days';
$$;

-- ---------------------------------------------------------------------------
-- Guards: what couples may and may not change
-- ---------------------------------------------------------------------------

create function private.guard_invitation()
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

create trigger invitations_guard
  before insert or update on public.invitations
  for each row execute function private.guard_invitation();

-- Couples may edit their name, never their role.
create function private.guard_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_privileged()
     and (new.role is distinct from old.role or new.email is distinct from old.email or new.id is distinct from old.id) then
    raise exception 'forbidden_change';
  end if;
  return new;
end;
$$;

create trigger profiles_guard
  before update on public.profiles
  for each row execute function private.guard_profile();

-- Guests belong to the invitation they were created for.
create function private.guard_guest()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_privileged()
     and (new.invitation_id is distinct from old.invitation_id or new.token is distinct from old.token) then
    raise exception 'forbidden_change';
  end if;
  return new;
end;
$$;

create trigger guests_guard
  before update on public.guests
  for each row execute function private.guard_guest();

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------

alter table public.templates enable row level security;
alter table public.plans enable row level security;
alter table public.reserved_slugs enable row level security;
alter table public.slug_redirects enable row level security;
alter table public.orders enable row level security;
alter table public.media enable row level security;
alter table public.audit_log enable row level security;

-- The catalogue is public: the landing page and onboarding read it.
grant select on public.templates, public.plans to anon;
revoke insert, update, delete on public.templates, public.plans from anon;
revoke all on public.reserved_slugs, public.slug_redirects, public.orders, public.media,
  public.audit_log from anon;

create policy "templates: read active or admin" on public.templates
  for select to anon, authenticated
  using (active or (select private.is_admin()));
create policy "templates: admin insert" on public.templates
  for insert to authenticated with check ((select private.is_admin()));
create policy "templates: admin update" on public.templates
  for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "templates: admin delete" on public.templates
  for delete to authenticated using ((select private.is_admin()));

create policy "plans: read" on public.plans
  for select to anon, authenticated
  using (active or (select private.is_admin()));
create policy "plans: admin insert" on public.plans
  for insert to authenticated with check ((select private.is_admin()));
create policy "plans: admin update" on public.plans
  for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "plans: admin delete" on public.plans
  for delete to authenticated using ((select private.is_admin()));

create policy "reserved_slugs: admin" on public.reserved_slugs
  for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

create policy "slug_redirects: owner or admin read" on public.slug_redirects
  for select to authenticated
  using ((select private.is_admin()) or (select private.owns_invitation(invitation_id)));
create policy "slug_redirects: admin insert" on public.slug_redirects
  for insert to authenticated with check ((select private.is_admin()));
create policy "slug_redirects: admin delete" on public.slug_redirects
  for delete to authenticated using ((select private.is_admin()));

-- profiles: couples may update their own (the guard protects role and email)
drop policy "profiles: admin update" on public.profiles;
create policy "profiles: update own or admin" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()) or (select private.is_admin()))
  with check (id = (select auth.uid()) or (select private.is_admin()));

-- invitations: couples create and edit their own (the guard protects the rest)
drop policy "invitations: admin insert" on public.invitations;
drop policy "invitations: admin update" on public.invitations;
drop policy "invitations: admin delete" on public.invitations;
create policy "invitations: insert own or admin" on public.invitations
  for insert to authenticated
  with check (owner_id = (select auth.uid()) or (select private.is_admin()));
create policy "invitations: update own or admin" on public.invitations
  for update to authenticated
  using (owner_id = (select auth.uid()) or (select private.is_admin()))
  with check (owner_id = (select auth.uid()) or (select private.is_admin()));
-- couples may delete an unpaid draft; anything paid stays
create policy "invitations: delete own draft or admin" on public.invitations
  for delete to authenticated
  using (
    (select private.is_admin())
    or (owner_id = (select auth.uid()) and status = 'draft' and paid_package is null)
  );

-- guests: Luxe couples manage their own list
drop policy "guests: admin insert" on public.guests;
drop policy "guests: admin update" on public.guests;
drop policy "guests: admin delete" on public.guests;
create policy "guests: insert luxe owner or admin" on public.guests
  for insert to authenticated
  with check ((select private.is_admin()) or (select private.owns_luxe_invitation(invitation_id)));
create policy "guests: update luxe owner or admin" on public.guests
  for update to authenticated
  using ((select private.is_admin()) or (select private.owns_luxe_invitation(invitation_id)))
  with check ((select private.is_admin()) or (select private.owns_luxe_invitation(invitation_id)));
create policy "guests: delete luxe owner or admin" on public.guests
  for delete to authenticated
  using ((select private.is_admin()) or (select private.owns_luxe_invitation(invitation_id)));

-- orders: couples read their own; they are created by create_order and
-- completed only by the payment webhook
create policy "orders: own or admin read" on public.orders
  for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));
create policy "orders: admin update" on public.orders
  for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- media: couples manage the files of their own invitations
create policy "media: owner or admin read" on public.media
  for select to authenticated
  using ((select private.is_admin()) or (select private.owns_invitation(invitation_id)));
create policy "media: owner insert" on public.media
  for insert to authenticated
  with check (owner_id = (select auth.uid()) and (select private.owns_invitation(invitation_id)));
create policy "media: owner or admin delete" on public.media
  for delete to authenticated
  using ((select private.is_admin()) or (select private.owns_invitation(invitation_id)));

create policy "audit_log: admin read" on public.audit_log
  for select to authenticated using ((select private.is_admin()));

-- ---------------------------------------------------------------------------
-- Storage: invitation-media/<invitation_id>/<file>
-- Public read (published invitations show these files; paths are random).
-- Couples write only inside their own invitations' folders.
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'invitation-media', 'invitation-media', true, 15728640,
  array['image/jpeg', 'image/png', 'image/webp', 'audio/mpeg', 'audio/mp4', 'audio/aac']
)
on conflict (id) do nothing;

create function private.owns_media_folder(p_name text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_folder text := split_part(p_name, '/', 1);
begin
  if v_folder !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return false;
  end if;
  return private.owns_invitation(v_folder::uuid) or private.is_admin();
end;
$$;

create policy "invitation-media: owner insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'invitation-media' and (select private.owns_media_folder(name)));
create policy "invitation-media: owner update" on storage.objects
  for update to authenticated
  using (bucket_id = 'invitation-media' and (select private.owns_media_folder(name)))
  with check (bucket_id = 'invitation-media' and (select private.owns_media_folder(name)));
create policy "invitation-media: owner delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'invitation-media' and (select private.owns_media_folder(name)));

-- ---------------------------------------------------------------------------
-- Couple API
-- ---------------------------------------------------------------------------

-- Is an address free? Callable before sign-up (onboarding step 3).
-- Returns 'available', 'invalid', 'reserved' or 'taken'.
create function public.check_slug(p_slug text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(private.slug_problem(lower(trim(p_slug))), 'available');
$$;

-- Publish an invitation: the draft becomes what guests see. Internal; callers
-- check permission first.
create function private.publish(p_invitation uuid, p_actor uuid)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_inv public.invitations;
  v_expires timestamptz;
begin
  select * into v_inv from public.invitations where id = p_invitation for update;
  if not found then
    raise exception 'invitation_not_found';
  end if;
  if v_inv.paid_package is null or v_inv.paid_package < v_inv.package then
    raise exception 'payment_required';
  end if;
  if jsonb_typeof(v_inv.draft_content -> 'events') is distinct from 'array'
     or jsonb_array_length(v_inv.draft_content -> 'events') = 0
     or not (v_inv.draft_content ? 'date') then
    raise exception 'draft_incomplete';
  end if;

  v_expires := private.expiry_for(v_inv.draft_content);

  perform set_config('vows.trusted', 'on', true);
  update public.invitations
  set content = draft_content,
      status = 'published',
      published_at = coalesce(published_at, now()),
      expires_at = v_expires
  where id = p_invitation;
  perform set_config('vows.trusted', 'off', true);

  insert into public.audit_log (actor_id, action, invitation_id, details)
  values (p_actor, 'publish', p_invitation, jsonb_build_object('expiresAt', v_expires));

  return v_expires;
end;
$$;

-- "Publish changes" from the dashboard. The app validates the draft with the
-- content schema before calling this.
create function public.publish_invitation(p_invitation uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_expires timestamptz;
begin
  if not (private.owns_invitation(p_invitation) or private.is_admin()) then
    raise exception 'invitation_not_found';
  end if;
  v_expires := private.publish(p_invitation, (select auth.uid()));
  return jsonb_build_object('expiresAt', v_expires);
end;
$$;

-- Start a payment for the invitation's package. The amount always comes from
-- plans; an upgrade costs the difference. Any earlier pending order for the
-- invitation is cancelled. The order id is the reference sent to Bachs.
create function public.create_order(p_invitation uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_inv public.invitations;
  v_price integer;
  v_paid_price integer := 0;
  v_kind public.order_kind := 'purchase';
  v_order public.orders;
begin
  select * into v_inv from public.invitations where id = p_invitation and owner_id = v_uid;
  if not found then
    raise exception 'invitation_not_found';
  end if;

  if not exists (select 1 from auth.users where id = v_uid and email_confirmed_at is not null) then
    raise exception 'email_not_verified';
  end if;

  if v_inv.paid_package is not null and v_inv.paid_package >= v_inv.package then
    raise exception 'already_paid';
  end if;

  select price_kobo into v_price from public.plans where package = v_inv.package and active;
  if v_price is null then
    raise exception 'plan_unavailable';
  end if;

  if v_inv.paid_package is not null then
    select price_kobo into v_paid_price from public.plans where package = v_inv.paid_package;
    v_kind := 'upgrade';
  end if;

  update public.orders set status = 'cancelled'
  where invitation_id = p_invitation and status = 'pending';

  insert into public.orders (invitation_id, user_id, package, kind, amount_kobo)
  values (p_invitation, v_uid, v_inv.package, v_kind, v_price - coalesce(v_paid_price, 0))
  returning * into v_order;

  return jsonb_build_object(
    'orderId', v_order.id,
    'package', v_order.package,
    'kind', v_order.kind,
    'amountKobo', v_order.amount_kobo,
    'currency', v_order.currency
  );
end;
$$;

-- Change the address of a live invitation; the old address keeps redirecting.
create function public.change_slug(p_invitation uuid, p_slug text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_inv public.invitations;
  v_slug text := lower(trim(p_slug));
  v_problem text;
begin
  select * into v_inv from public.invitations where id = p_invitation for update;
  if not found or not (v_inv.owner_id = (select auth.uid()) or private.is_admin()) then
    raise exception 'invitation_not_found';
  end if;
  if v_slug = v_inv.slug then
    return;
  end if;
  v_problem := private.slug_problem(v_slug, p_invitation);
  if v_problem is not null then
    raise exception 'slug_%', v_problem;
  end if;

  if v_inv.status <> 'draft' then
    insert into public.slug_redirects (old_slug, invitation_id) values (v_inv.slug, p_invitation)
    on conflict (old_slug) do nothing;
  end if;
  -- the new address may be one of this invitation's own old ones
  delete from public.slug_redirects where old_slug = v_slug and invitation_id = p_invitation;

  perform set_config('vows.trusted', 'on', true);
  update public.invitations set slug = v_slug where id = p_invitation;
  perform set_config('vows.trusted', 'off', true);

  insert into public.audit_log (actor_id, action, invitation_id, details)
  values ((select auth.uid()), 'change_slug', p_invitation,
          jsonb_build_object('from', v_inv.slug, 'to', v_slug));
end;
$$;

-- ---------------------------------------------------------------------------
-- Payment webhook (server only, with the service role)
-- ---------------------------------------------------------------------------

-- Mark an order paid after the provider confirms it. Idempotent: a repeated
-- webhook for a paid order changes nothing. The amount and currency must match
-- what we asked for. Publishes the invitation when it was still a draft.
create function private.complete_order(
  p_order uuid,
  p_provider_reference text,
  p_amount_kobo integer,
  p_currency text,
  p_payload jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.orders;
  v_inv public.invitations;
  v_published boolean := false;
begin
  select * into v_order from public.orders where id = p_order for update;
  if not found then
    raise exception 'order_not_found';
  end if;
  if v_order.status = 'paid' then
    return jsonb_build_object('status', 'paid', 'alreadyPaid', true);
  end if;

  if p_amount_kobo is distinct from v_order.amount_kobo or upper(p_currency) is distinct from v_order.currency then
    update public.orders
    set status = 'failed', provider_reference = p_provider_reference, provider_payload = p_payload
    where id = p_order;
    insert into public.audit_log (action, invitation_id, order_id, details)
    values ('payment_mismatch', v_order.invitation_id, p_order,
            jsonb_build_object('amountKobo', p_amount_kobo, 'currency', p_currency));
    return jsonb_build_object('status', 'failed', 'reason', 'amount_mismatch');
  end if;

  -- a payment for an order the couple abandoned still counts
  update public.orders
  set status = 'paid', paid_at = now(), provider_reference = p_provider_reference, provider_payload = p_payload
  where id = p_order;

  insert into public.audit_log (actor_id, action, invitation_id, order_id, details)
  values (v_order.user_id, 'payment', v_order.invitation_id, p_order,
          jsonb_build_object('package', v_order.package, 'amountKobo', v_order.amount_kobo));

  if v_order.invitation_id is not null then
    update public.invitations
    set paid_package = greatest(paid_package, v_order.package)
    where id = v_order.invitation_id
    returning * into v_inv;

    if v_inv.status = 'draft' and v_inv.paid_package >= v_inv.package then
      begin
        perform private.publish(v_inv.id, v_order.user_id);
        v_published := true;
      exception when others then
        -- an incomplete draft stays a draft; the payment is still recorded
        v_published := false;
      end;
    end if;
  end if;

  return jsonb_build_object('status', 'paid', 'published', v_published);
end;
$$;

-- ---------------------------------------------------------------------------
-- The guest API returns the template again
-- ---------------------------------------------------------------------------

create or replace function public.get_invitation(p_slug text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'slug', i.slug,
    'template', i.template,
    'package', i.package,
    'content', i.content,
    'rsvpDeadline', i.rsvp_deadline,
    'sharedSeatCap', i.shared_seat_cap,
    'updatedAt', i.updated_at
  )
  from public.invitations i
  where i.slug = lower(trim(p_slug)) and i.status = 'published';
$$;

-- ---------------------------------------------------------------------------
-- Function privileges
-- ---------------------------------------------------------------------------

revoke execute on all functions in schema private from public, anon;
grant execute on function
  private.is_admin(),
  private.request_role(),
  private.is_privileged(),
  private.owns_invitation(uuid),
  private.owns_luxe_invitation(uuid),
  private.owns_media_folder(text)
to authenticated;
-- the payment webhook runs with the service role
grant usage on schema private to service_role;
grant execute on function private.complete_order(uuid, text, integer, text, jsonb) to service_role;

revoke execute on function public.check_slug(text) from public;
grant execute on function public.check_slug(text) to anon, authenticated;

revoke execute on function
  public.publish_invitation(uuid),
  public.create_order(uuid),
  public.change_slug(uuid, text)
from public, anon;
grant execute on function
  public.publish_invitation(uuid),
  public.create_order(uuid),
  public.change_slug(uuid, text)
to authenticated;
