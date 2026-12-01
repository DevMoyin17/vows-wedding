-- =============================================================================
-- VOWS platform schema
--
-- Tables:   profiles, invitations, guests, rsvps
-- Access:   RLS on every table. Anonymous visitors have no table access at all;
--           guests reach data only through the SECURITY DEFINER functions in
--           20261201145139_guest_api.sql. Admins see everything; couples can
--           read their own invitations, guests and replies.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------

create type public.app_role as enum ('couple', 'admin');
create type public.invitation_package as enum ('essential', 'signature', 'luxe');
create type public.invitation_status as enum ('draft', 'published', 'archived');
create type public.rsvp_choice as enum ('accepts', 'declines');
create type public.rsvp_source as enum ('personal', 'shared');

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Short, URL-safe, unguessable token for personal guest links (?g=...).
-- 12 characters from a 57-symbol alphabet (no 0/O, 1/l/I) ≈ 70 bits of entropy.
create function public.generate_guest_token()
returns text
language plpgsql
volatile
set search_path = ''
as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  bytes bytea := extensions.gen_random_bytes(12);
  result text := '';
  i int;
begin
  for i in 0..11 loop
    result := result || substr(alphabet, (get_byte(bytes, i) % length(alphabet)) + 1, 1);
  end loop;
  return result;
end;
$$;

-- Normalise a phone number to E.164. Nigerian local numbers (080…, 70…)
-- become +234…. Returns null when the input cannot be a phone number.
-- Mirrored in lib/phone.ts — keep the two in sync.
create function public.normalize_phone(p_phone text)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  raw text := coalesce(trim(p_phone), '');
  digits text := regexp_replace(raw, '\D', '', 'g');
begin
  if digits = '' then
    return null;
  end if;

  if left(raw, 1) = '+' then
    null; -- already international
  elsif left(digits, 2) = '00' then
    digits := substr(digits, 3);
  elsif left(digits, 3) = '234' then
    null;
  elsif left(digits, 1) = '0' and length(digits) = 11 then
    digits := '234' || substr(digits, 2);
  elsif length(digits) = 10 and left(digits, 1) in ('7', '8', '9') then
    digits := '234' || digits;
  else
    return null;
  end if;

  if length(digits) < 8 or length(digits) > 15 then
    return null;
  end if;
  if left(digits, 3) = '234' and length(digits) <> 13 then
    return null;
  end if;

  return '+' || digits;
end;
$$;

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text,
  role public.app_role not null default 'couple',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Every new auth user gets a profile. Admins are promoted by hand (SQL).
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, coalesce(new.email, ''), new.raw_user_meta_data ->> 'full_name');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;

-- ---------------------------------------------------------------------------
-- invitations
-- ---------------------------------------------------------------------------

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique
    check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) between 3 and 60),
  owner_id uuid references public.profiles (id) on delete set null,
  template text not null default 'emerald',
  package public.invitation_package not null default 'signature',
  status public.invitation_status not null default 'draft',
  content jsonb not null default '{}'::jsonb check (jsonb_typeof(content) = 'object'),
  rsvp_deadline timestamptz,
  shared_seat_cap smallint not null default 2 check (shared_seat_cap between 1 and 10),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index invitations_owner_idx on public.invitations (owner_id);

create trigger invitations_set_updated_at
  before update on public.invitations
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- guests
-- ---------------------------------------------------------------------------

create table public.guests (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations (id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 120),
  phone text,
  group_label text check (group_label is null or length(group_label) <= 60),
  seats_allowed smallint not null default 1 check (seats_allowed between 1 and 20),
  token text not null unique default public.generate_guest_token(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index guests_invitation_idx on public.guests (invitation_id);

create trigger guests_set_updated_at
  before update on public.guests
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- rsvps
-- ---------------------------------------------------------------------------

create table public.rsvps (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations (id) on delete cascade,
  guest_id uuid references public.guests (id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 120),
  phone text,
  phone_normalized text,
  choice public.rsvp_choice not null,
  attending_count smallint not null check (attending_count between 0 and 20),
  note text check (note is null or length(note) <= 1000),
  source public.rsvp_source not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  -- Personal replies belong to a guest; shared replies are identified by phone.
  constraint rsvps_source_matches_guest check ((source = 'personal') = (guest_id is not null)),
  constraint rsvps_shared_has_phone check (source = 'personal' or phone_normalized is not null),
  -- "Accepts" means at least one person attends; "declines" means nobody does.
  constraint rsvps_count_matches_choice check (
    (choice = 'accepts' and attending_count >= 1) or
    (choice = 'declines' and attending_count = 0)
  )
);

create index rsvps_invitation_idx on public.rsvps (invitation_id);
create unique index rsvps_one_per_guest on public.rsvps (guest_id) where guest_id is not null;
create unique index rsvps_one_per_shared_phone
  on public.rsvps (invitation_id, phone_normalized) where guest_id is null;

create trigger rsvps_set_updated_at
  before update on public.rsvps
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.invitations enable row level security;
alter table public.guests enable row level security;
alter table public.rsvps enable row level security;

-- Anonymous visitors never touch tables directly.
revoke all on public.profiles, public.invitations, public.guests, public.rsvps from anon;

-- profiles
create policy "profiles: read own" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "profiles: admin all" on public.profiles
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- invitations
create policy "invitations: owner read" on public.invitations
  for select to authenticated using (owner_id = (select auth.uid()));
create policy "invitations: admin all" on public.invitations
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- guests
create policy "guests: owner read" on public.guests
  for select to authenticated using (
    exists (
      select 1 from public.invitations i
      where i.id = guests.invitation_id and i.owner_id = (select auth.uid())
    )
  );
create policy "guests: admin all" on public.guests
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- rsvps
create policy "rsvps: owner read" on public.rsvps
  for select to authenticated using (
    exists (
      select 1 from public.invitations i
      where i.id = rsvps.invitation_id and i.owner_id = (select auth.uid())
    )
  );
create policy "rsvps: admin all" on public.rsvps
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- Function privileges: internal helpers are not callable from the API.
-- ---------------------------------------------------------------------------

-- generate_guest_token runs as the default for guests.token, so admins need it.
revoke execute on function public.generate_guest_token() from public, anon;
grant execute on function public.generate_guest_token() to authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.set_updated_at() from public, anon, authenticated;
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;
