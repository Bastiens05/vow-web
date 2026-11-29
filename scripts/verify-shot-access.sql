-- Shot list access. Empty database, rolled back.
--   createdb vow_shots_rls
--   psql vow_shots_rls -v ON_ERROR_STOP=1 -f scripts/verify-shot-access.sql

\set ON_ERROR_STOP on

do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then
    create role authenticated nologin;
  end if;
end $$;

begin;

do $$
begin
  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'weddings') then
    raise exception 'Refus : base VOW déjà présente.';
  end if;
end $$;

create schema if not exists auth;
create or replace function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid;
$$;
grant authenticated to current_user;
grant usage on schema public to authenticated;

create type public.app_role as enum ('vendor', 'couple');
create type public.vendor_category as enum ('photographer', 'videographer', 'dj', 'caterer');
create table public.profiles (id uuid primary key);
create table public.weddings (id uuid primary key);
create table public.wedding_members (
  wedding_id uuid not null references public.weddings (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  member_role public.app_role not null,
  primary key (wedding_id, user_id)
);
create table public.vendor_profiles (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  category public.vendor_category not null
);
create table public.guests (
  id uuid primary key,
  wedding_id uuid not null references public.weddings (id) on delete cascade,
  full_name text not null,
  email text,
  sort_order integer not null default 0
);
alter table public.guests enable row level security;

create or replace function public.is_wedding_couple(wid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.wedding_members
    where wedding_id = wid and user_id = auth.uid() and member_role = 'couple'
  );
$$;

\ir ../supabase/migrations/20261129170000_shot_list.sql
\ir ../supabase/migrations/20261129191000_guest_families.sql

insert into public.profiles (id) values
  ('10000000-0000-4000-8000-000000000001'),
  ('10000000-0000-4000-8000-000000000002'),
  ('10000000-0000-4000-8000-000000000003'),
  ('10000000-0000-4000-8000-000000000004'),
  ('10000000-0000-4000-8000-000000000005');
insert into public.weddings (id) values ('11111111-1111-4111-8111-111111111111');
insert into public.wedding_members (wedding_id, user_id, member_role) values
  ('11111111-1111-4111-8111-111111111111', '10000000-0000-4000-8000-000000000001', 'couple'),
  ('11111111-1111-4111-8111-111111111111', '10000000-0000-4000-8000-000000000002', 'vendor'),
  ('11111111-1111-4111-8111-111111111111', '10000000-0000-4000-8000-000000000003', 'vendor'),
  ('11111111-1111-4111-8111-111111111111', '10000000-0000-4000-8000-000000000004', 'vendor'),
  ('11111111-1111-4111-8111-111111111111', '10000000-0000-4000-8000-000000000005', 'vendor');
insert into public.vendor_profiles (user_id, category) values
  ('10000000-0000-4000-8000-000000000002', 'photographer'),
  ('10000000-0000-4000-8000-000000000003', 'videographer'),
  ('10000000-0000-4000-8000-000000000004', 'dj'),
  ('10000000-0000-4000-8000-000000000005', 'caterer');
insert into public.guests (id, wedding_id, full_name, email) values (
  '30000000-0000-4000-8000-000000000001',
  '11111111-1111-4111-8111-111111111111',
  'Camille Martin',
  'camille@example.com'
);
insert into public.shot_items (id, wedding_id, kind, title) values (
  '40000000-0000-4000-8000-000000000001',
  '11111111-1111-4111-8111-111111111111',
  'moment',
  'Première danse'
);

set role authenticated;

select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000004', true);
do $$
declare n int;
begin
  select count(*) into n from public.shot_items;
  if n <> 0 then raise exception 'Le DJ lit % prise(s)', n; end if;
  select count(*) into n from public.shot_guest_names('11111111-1111-4111-8111-111111111111');
  if n <> 0 then raise exception 'Le DJ lit % nom(s)', n; end if;
  raise notice 'OK DJ : 0';
end $$;

select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000005', true);
do $$
declare n int;
begin
  select count(*) into n from public.shot_items;
  if n <> 0 then raise exception 'Le traiteur lit % prise(s)', n; end if;
  raise notice 'OK traiteur : 0';
end $$;

select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000002', true);
do $$
declare n int;
declare seen text;
begin
  select count(*) into n from public.shot_items;
  if n <> 1 then raise exception 'Le photographe voit % prise(s)', n; end if;
  select full_name into seen from public.shot_guest_names('11111111-1111-4111-8111-111111111111');
  if seen is distinct from 'Camille Martin' then raise exception 'Nom photo : %', seen; end if;
  if seen ilike '%@%' then raise exception 'Le photographe reçoit un courriel'; end if;
  update public.shot_items set done_at = now() where id = '40000000-0000-4000-8000-000000000001';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'Le photographe n''a pas coché'; end if;
  raise notice 'OK photographe';
end $$;

select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000003', true);
do $$
declare n int;
begin
  select count(*) into n from public.shot_items;
  if n <> 1 then raise exception 'Le vidéaste voit % prise(s)', n; end if;
  select count(*) into n from public.shot_guest_names('11111111-1111-4111-8111-111111111111');
  if n <> 1 then raise exception 'Le vidéaste ne lit pas les noms'; end if;
  raise notice 'OK vidéaste';
end $$;

reset role;
insert into public.guest_families (id, wedding_id, label, side) values (
  '50000000-0000-4000-8000-000000000001',
  '11111111-1111-4111-8111-111111111111',
  'Famille Martin',
  'one'
);
insert into public.guest_family_members (guest_id, family_id, wedding_id) values (
  '30000000-0000-4000-8000-000000000001',
  '50000000-0000-4000-8000-000000000001',
  '11111111-1111-4111-8111-111111111111'
);

set role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000004', true);
do $$
declare n int;
begin
  select count(*) into n from public.guest_families;
  if n <> 0 then raise exception 'Le DJ lit % famille(s)', n; end if;
  raise notice 'OK DJ familles : 0';
end $$;

select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000002', true);
do $$
declare n int;
begin
  select count(*) into n from public.guest_families;
  if n <> 1 then raise exception 'Le photographe voit % famille(s)', n; end if;
  insert into public.guest_families (wedding_id, label, side) values (
    '11111111-1111-4111-8111-111111111111', 'Pirate', 'two'
  );
  raise exception 'Le photographe a créé une famille';
exception
  when others then
    if sqlerrm ilike '%row-level security%' or sqlerrm ilike '%photographe a créé%' then
      if sqlerrm ilike '%photographe a créé%' then raise; end if;
      raise notice 'OK photographe : lit les familles, n''écrit pas';
    else
      raise;
    end if;
end $$;

reset role;
rollback;
