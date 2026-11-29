-- Local proof for the seating plan.
-- Run on an empty database. The script rolls back.
--   createdb vow_seating_rls
--   psql vow_seating_rls -v ON_ERROR_STOP=1 -f scripts/verify-seating-access.sql

\set ON_ERROR_STOP on

do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then
    create role authenticated nologin;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'anon') then
    create role anon nologin;
  end if;
end $$;

begin;

do $$
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'weddings'
  ) then
    raise exception 'Refus : cette base a déjà le schéma VOW. Utilisez une base vide.';
  end if;
end $$;

create schema if not exists auth;

create or replace function auth.uid()
returns uuid
language sql
stable
as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid;
$$;

grant authenticated to current_user;
grant anon to current_user;
grant usage on schema public to authenticated, anon;
grant usage on schema auth to authenticated;

create type public.app_role as enum ('vendor', 'couple');
create type public.vendor_category as enum (
  'photographer', 'videographer', 'dj', 'florist', 'caterer', 'venue', 'planner', 'cake', 'other'
);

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
  phone text
);

create table public.seating_tables (
  id uuid primary key,
  wedding_id uuid not null references public.weddings (id) on delete cascade,
  name text not null,
  capacity integer not null default 8,
  sort_order integer not null default 0
);

create table public.seating_assignments (
  guest_id uuid primary key references public.guests (id) on delete cascade,
  table_id uuid not null references public.seating_tables (id) on delete cascade
);

create or replace function public.is_wedding_couple(wid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.wedding_members
    where wedding_id = wid
      and user_id = auth.uid()
      and member_role = 'couple'
  );
$$;

alter table public.guests enable row level security;
alter table public.seating_tables enable row level security;
alter table public.seating_assignments enable row level security;
grant select on public.guests to authenticated;
grant select on public.wedding_members, public.vendor_profiles to authenticated;
grant select, insert, update, delete on public.seating_tables, public.seating_assignments to authenticated;

-- Reproduces the existing guest-sheet audience: couple, caterer, venue, planner.
create policy guests_select on public.guests
  for select to authenticated
  using (
    exists (
      select 1
      from public.wedding_members m
      left join public.vendor_profiles v on v.user_id = m.user_id
      where m.wedding_id = guests.wedding_id
        and m.user_id = auth.uid()
        and (
          m.member_role = 'couple'
          or (m.member_role = 'vendor' and v.category::text in ('caterer', 'venue', 'planner'))
        )
    )
  );

\ir ../supabase/migrations/20261129130000_guest_diets.sql
\ir ../supabase/migrations/20261129150000_seating_plan.sql

insert into public.profiles (id) values
  ('10000000-0000-4000-8000-000000000001'),
  ('10000000-0000-4000-8000-000000000002'),
  ('10000000-0000-4000-8000-000000000003'),
  ('10000000-0000-4000-8000-000000000004'),
  ('10000000-0000-4000-8000-000000000005'),
  ('10000000-0000-4000-8000-000000000006'),
  ('10000000-0000-4000-8000-000000000007'),
  ('10000000-0000-4000-8000-000000000008');

insert into public.weddings (id) values ('11111111-1111-4111-8111-111111111111');

insert into public.wedding_members (wedding_id, user_id, member_role) values
  ('11111111-1111-4111-8111-111111111111', '10000000-0000-4000-8000-000000000001', 'couple'),
  ('11111111-1111-4111-8111-111111111111', '10000000-0000-4000-8000-000000000002', 'vendor'),
  ('11111111-1111-4111-8111-111111111111', '10000000-0000-4000-8000-000000000003', 'vendor'),
  ('11111111-1111-4111-8111-111111111111', '10000000-0000-4000-8000-000000000004', 'vendor'),
  ('11111111-1111-4111-8111-111111111111', '10000000-0000-4000-8000-000000000005', 'vendor'),
  ('11111111-1111-4111-8111-111111111111', '10000000-0000-4000-8000-000000000006', 'vendor'),
  ('11111111-1111-4111-8111-111111111111', '10000000-0000-4000-8000-000000000007', 'vendor'),
  ('11111111-1111-4111-8111-111111111111', '10000000-0000-4000-8000-000000000008', 'vendor');

insert into public.vendor_profiles (user_id, category) values
  ('10000000-0000-4000-8000-000000000002', 'caterer'),
  ('10000000-0000-4000-8000-000000000003', 'venue'),
  ('10000000-0000-4000-8000-000000000004', 'planner'),
  ('10000000-0000-4000-8000-000000000005', 'dj'),
  ('10000000-0000-4000-8000-000000000006', 'photographer'),
  ('10000000-0000-4000-8000-000000000007', 'cake'),
  ('10000000-0000-4000-8000-000000000008', 'florist');

insert into public.guests (id, wedding_id, full_name, email, phone) values (
  '30000000-0000-4000-8000-000000000001',
  '11111111-1111-4111-8111-111111111111',
  'Camille Martin',
  'camille@example.com',
  '0612345678'
);

update public.guest_diets
set diet = 'vegan', allergens = array['gluten']
where guest_id = '30000000-0000-4000-8000-000000000001';

insert into public.seating_tables (id, wedding_id, name, capacity, shape) values (
  '40000000-0000-4000-8000-000000000001',
  '11111111-1111-4111-8111-111111111111',
  'Table 1',
  8,
  'round'
);

insert into public.seating_assignments (guest_id, table_id) values (
  '30000000-0000-4000-8000-000000000001',
  '40000000-0000-4000-8000-000000000001'
);

do $$
declare columns text;
begin
  select string_agg(column_name, ',') into columns
  from information_schema.columns
  where table_schema = 'public' and table_name = 'seating_tables';
  if columns !~ 'shape' or columns ~* 'email|phone' then
    raise exception 'Colonnes inattendues : %', columns;
  end if;
  raise notice 'OK colonnes tables : %', columns;
end $$;

set role authenticated;

select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000005', true);
do $$
declare n int;
begin
  select count(*) into n from public.seating_tables;
  if n <> 0 then raise exception 'Le DJ lit % table(s)', n; end if;
  select count(*) into n from public.seating_assignments;
  if n <> 0 then raise exception 'Le DJ lit % placement(s)', n; end if;
  select count(*) into n from public.guests;
  if n <> 0 then raise exception 'Le DJ lit % invité(s)', n; end if;
  raise notice 'OK DJ : 0';
end $$;

select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000006', true);
do $$
declare n int;
begin
  select count(*) into n from public.seating_tables;
  if n <> 0 then raise exception 'Le photographe lit % table(s)', n; end if;
  select count(*) into n from public.seating_assignments;
  if n <> 0 then raise exception 'Le photographe lit % placement(s)', n; end if;
  raise notice 'OK photographe : 0 table';
end $$;

select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000007', true);
do $$
declare n int;
begin
  select count(*) into n from public.seating_tables;
  if n <> 0 then raise exception 'Le pâtissier lit % table(s)', n; end if;
  select count(*) into n from public.guest_diets;
  if n <> 1 then raise exception 'Le pâtissier devrait lire le régime, vu %', n; end if;
  raise notice 'OK pâtissier : régimes oui, plan non';
end $$;

select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000008', true);
do $$
declare n int;
begin
  select count(*) into n from public.seating_tables;
  if n <> 0 then raise exception 'Le fleuriste lit % table(s)', n; end if;
  raise notice 'OK fleuriste : 0';
end $$;

select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000003', true);
do $$
declare
  n int;
  seen text;
begin
  select count(*) into n from public.seating_tables;
  if n <> 1 then raise exception 'Le lieu voit % table(s)', n; end if;
  select count(*) into n from public.seating_assignments;
  if n <> 1 then raise exception 'Le lieu voit % placement(s)', n; end if;
  select full_name into seen from public.guests;
  if seen is distinct from 'Camille Martin' then raise exception 'Nom inattendu : %', seen; end if;
  select count(*) into n from public.guest_diets;
  if n <> 0 then raise exception 'Le lieu lit % régime(s)', n; end if;
  update public.seating_tables set name = 'Piratée' where id = '40000000-0000-4000-8000-000000000001';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'Le lieu a modifié la table'; end if;
  raise notice 'OK lieu : tables et nom, pas les régimes';
end $$;

select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000004', true);
do $$
declare n int;
begin
  select count(*) into n from public.seating_tables;
  if n <> 1 then raise exception 'Le planner voit % table(s)', n; end if;
  select count(*) into n from public.guests;
  if n <> 1 then raise exception 'Le planner voit % nom(s)', n; end if;
  select count(*) into n from public.guest_diets;
  if n <> 0 then raise exception 'Le planner lit % régime(s)', n; end if;
  raise notice 'OK planner : tables et nom, pas les régimes';
end $$;

select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000002', true);
do $$
declare
  n int;
  seen text;
begin
  select count(*) into n from public.seating_tables;
  if n <> 1 then raise exception 'Le traiteur voit % table(s)', n; end if;
  select full_name into seen from public.guests;
  if seen is distinct from 'Camille Martin' then raise exception 'Nom traiteur : %', seen; end if;
  select diet into seen from public.guest_diets;
  if seen is distinct from 'vegan' then raise exception 'Régime traiteur : %', seen; end if;
  if seen ilike '%camille@example.com%' or seen ilike '%0612345678%' then
    raise exception 'Le traiteur voit un contact';
  end if;
  update public.seating_tables set capacity = 4 where id = '40000000-0000-4000-8000-000000000001';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'Le traiteur a modifié la table'; end if;
  raise notice 'OK traiteur : plan, nom et régime';
end $$;

select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', true);
do $$
declare n int;
begin
  update public.seating_tables set shape = 'rect' where id = '40000000-0000-4000-8000-000000000001';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'Le couple a modifié % table(s)', n; end if;
  raise notice 'OK couple : écriture';
end $$;

reset role;
rollback;
