-- Local proof that a DJ and a photographer cannot read guest diets.
-- Run on an empty database. The script opens a transaction and rolls it back.
--   createdb vow_diet_rls
--   psql vow_diet_rls -v ON_ERROR_STOP=1 -f scripts/verify-diet-access.sql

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

create table public.profiles (
  id uuid primary key
);

create table public.weddings (
  id uuid primary key
);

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
  phone text,
  notes text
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

\ir ../supabase/migrations/20261129130000_guest_diets.sql

insert into public.profiles (id) values
  ('10000000-0000-4000-8000-000000000001'),
  ('10000000-0000-4000-8000-000000000002'),
  ('10000000-0000-4000-8000-000000000003'),
  ('10000000-0000-4000-8000-000000000004'),
  ('10000000-0000-4000-8000-000000000005'),
  ('10000000-0000-4000-8000-000000000006'),
  ('10000000-0000-4000-8000-000000000007'),
  ('10000000-0000-4000-8000-000000000008');

insert into public.weddings (id) values
  ('11111111-1111-4111-8111-111111111111'),
  ('22222222-2222-4222-8222-222222222222');

insert into public.wedding_members (wedding_id, user_id, member_role) values
  ('11111111-1111-4111-8111-111111111111', '10000000-0000-4000-8000-000000000001', 'couple'),
  ('11111111-1111-4111-8111-111111111111', '10000000-0000-4000-8000-000000000002', 'vendor'),
  ('11111111-1111-4111-8111-111111111111', '10000000-0000-4000-8000-000000000003', 'vendor'),
  ('11111111-1111-4111-8111-111111111111', '10000000-0000-4000-8000-000000000004', 'vendor'),
  ('11111111-1111-4111-8111-111111111111', '10000000-0000-4000-8000-000000000005', 'vendor'),
  ('11111111-1111-4111-8111-111111111111', '10000000-0000-4000-8000-000000000006', 'vendor'),
  ('11111111-1111-4111-8111-111111111111', '10000000-0000-4000-8000-000000000007', 'vendor'),
  ('22222222-2222-4222-8222-222222222222', '10000000-0000-4000-8000-000000000008', 'vendor');

insert into public.vendor_profiles (user_id, category) values
  ('10000000-0000-4000-8000-000000000002', 'caterer'),
  ('10000000-0000-4000-8000-000000000003', 'cake'),
  ('10000000-0000-4000-8000-000000000004', 'dj'),
  ('10000000-0000-4000-8000-000000000005', 'photographer'),
  ('10000000-0000-4000-8000-000000000006', 'venue'),
  ('10000000-0000-4000-8000-000000000007', 'planner'),
  ('10000000-0000-4000-8000-000000000008', 'caterer');

insert into public.guests (id, wedding_id, full_name, email, phone, notes) values
  (
    '30000000-0000-4000-8000-000000000001',
    '11111111-1111-4111-8111-111111111111',
    'Camille Martin',
    'camille@example.com',
    '0612345678',
    'amie de la famille'
  );

update public.guest_diets
set diet = 'vegan', allergens = array['gluten', 'nuts']
where guest_id = '30000000-0000-4000-8000-000000000001';

do $$
declare
  columns text;
begin
  select string_agg(column_name, ',') into columns
  from information_schema.columns
  where table_schema = 'public' and table_name = 'guest_diets';
  if columns ~* 'email|phone|contact' then
    raise exception 'guest_diets expose un contact : %', columns;
  end if;
  raise notice 'OK colonnes : %', columns;
end $$;

-- DJ
set role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000004', true);
do $$
declare n int;
begin
  select count(*) into n from public.guest_diets;
  if n <> 0 then raise exception 'Le DJ lit % régime(s)', n; end if;
  raise notice 'OK DJ : 0 ligne';
end $$;

-- Photographe
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000005', true);
do $$
declare n int;
begin
  select count(*) into n from public.guest_diets;
  if n <> 0 then raise exception 'Le photographe lit % régime(s)', n; end if;
  raise notice 'OK photographe : 0 ligne';
end $$;

-- Lieu
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000006', true);
do $$
declare n int;
begin
  select count(*) into n from public.guest_diets;
  if n <> 0 then raise exception 'Le lieu lit % régime(s)', n; end if;
  raise notice 'OK lieu : 0 ligne';
end $$;

-- Planner
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000007', true);
do $$
declare n int;
begin
  select count(*) into n from public.guest_diets;
  if n <> 0 then raise exception 'Le planner lit % régime(s)', n; end if;
  raise notice 'OK planner : 0 ligne';
end $$;

-- Traiteur d'un autre mariage
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000008', true);
do $$
declare n int;
begin
  select count(*) into n from public.guest_diets;
  if n <> 0 then raise exception 'Un traiteur extérieur lit % régime(s)', n; end if;
  raise notice 'OK traiteur extérieur : 0 ligne';
end $$;

-- Traiteur du mariage : nom et régime, jamais le courriel de l'invité
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000002', true);
do $$
declare
  n int;
  seen text;
begin
  select count(*) into n from public.guest_diets;
  if n <> 1 then raise exception 'Le traiteur voit % ligne(s), 1 attendue', n; end if;
  select full_name || '|' || diet || '|' || (
    select string_agg(code, ',' order by code) from unnest(allergens) as code
  ) into seen
  from public.guest_diets;
  if seen is distinct from 'Camille Martin|vegan|gluten,nuts' then
    raise exception 'Lecture traiteur inattendue : %', seen;
  end if;
  if seen ilike '%camille@example.com%' or seen ilike '%0612345678%' then
    raise exception 'Le traiteur voit un contact : %', seen;
  end if;
  raise notice 'OK traiteur : %', seen;
end $$;

-- Le pâtissier lit, il n'écrit pas
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000003', true);
do $$
declare n int;
begin
  select count(*) into n from public.guest_diets;
  if n <> 1 then raise exception 'Le pâtissier voit % ligne(s), 1 attendue', n; end if;
  update public.guest_diets set diet = 'halal' where guest_id = '30000000-0000-4000-8000-000000000001';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'Le pâtissier a modifié % ligne(s)', n; end if;
  raise notice 'OK pâtissier : lecture seule';
end $$;

-- Le traiteur n'écrit pas non plus
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000002', true);
do $$
declare n int;
begin
  update public.guest_diets set diet = 'halal' where guest_id = '30000000-0000-4000-8000-000000000001';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'Le traiteur a modifié % ligne(s)', n; end if;
  delete from public.guest_diets where guest_id = '30000000-0000-4000-8000-000000000001';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'Le traiteur a supprimé % ligne(s)', n; end if;
  raise notice 'OK traiteur : écriture refusée';
end $$;

-- Le DJ ne supprime pas
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000004', true);
do $$
declare n int;
begin
  delete from public.guest_diets where guest_id = '30000000-0000-4000-8000-000000000001';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'Le DJ a supprimé % ligne(s)', n; end if;
  raise notice 'OK DJ : suppression refusée';
end $$;

-- Le couple peut modifier
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', true);
do $$
declare n int;
begin
  update public.guest_diets
  set diet = 'halal', note = 'sans fruits à coque'
  where guest_id = '30000000-0000-4000-8000-000000000001';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'Le couple a modifié % ligne(s)', n; end if;
  raise notice 'OK couple : écriture';
end $$;

-- Un DJ ne peut pas insérer
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000004', true);
do $$
begin
  insert into public.guest_diets (guest_id, wedding_id, full_name, diet)
  values (
    '30000000-0000-4000-8000-000000000001',
    '11111111-1111-4111-8111-111111111111',
    'Camille Martin',
    'vegan'
  );
  raise exception 'Le DJ a pu écrire';
exception
  when others then
    if sqlerrm ilike '%row-level security%' or sqlerrm ilike '%permission denied%' then
      raise notice 'OK DJ : écriture refusée';
    else
      raise;
    end if;
end $$;

reset role;

-- Budget du couple : aucun prestataire, pas même le traiteur.
\ir ../supabase/migrations/20261129140000_couple_budget_posts.sql

insert into public.budget_posts (id, wedding_id, category, label, planned_cents, actual_cents, sort_order)
values (
  '40000000-0000-4000-8000-000000000001',
  '11111111-1111-4111-8111-111111111111',
  'caterer',
  'Traiteur',
  100000,
  80000,
  1
);

insert into public.budget_deposits (post_id, wedding_id, amount_cents, due_on, paid_on)
values (
  '40000000-0000-4000-8000-000000000001',
  '11111111-1111-4111-8111-111111111111',
  30000,
  '2026-06-01',
  null
);

set role authenticated;

select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000004', true);
do $$
declare n int;
begin
  select count(*) into n from public.budget_posts;
  if n <> 0 then raise exception 'Le DJ lit % poste(s) de budget', n; end if;
  select count(*) into n from public.budget_deposits;
  if n <> 0 then raise exception 'Le DJ lit % acompte(s)', n; end if;
  raise notice 'OK DJ budget : 0';
end $$;

select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000005', true);
do $$
declare n int;
begin
  select count(*) into n from public.budget_posts;
  if n <> 0 then raise exception 'Le photographe lit % poste(s) de budget', n; end if;
  select count(*) into n from public.budget_deposits;
  if n <> 0 then raise exception 'Le photographe lit % acompte(s)', n; end if;
  raise notice 'OK photographe budget : 0';
end $$;

select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000002', true);
do $$
declare n int;
begin
  select count(*) into n from public.budget_posts;
  if n <> 0 then raise exception 'Le traiteur lit % poste(s) de budget', n; end if;
  select count(*) into n from public.budget_deposits;
  if n <> 0 then raise exception 'Le traiteur lit % acompte(s)', n; end if;
  update public.budget_posts set planned_cents = 1 where id = '40000000-0000-4000-8000-000000000001';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'Le traiteur a modifié le budget'; end if;
  raise notice 'OK traiteur budget : 0';
end $$;

select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000003', true);
do $$
declare n int;
begin
  select count(*) into n from public.budget_posts;
  if n <> 0 then raise exception 'Le pâtissier lit % poste(s) de budget', n; end if;
  raise notice 'OK pâtissier budget : 0';
end $$;

select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', true);
do $$
declare n int;
begin
  select count(*) into n from public.budget_posts;
  if n <> 1 then raise exception 'Le couple voit % poste(s), 1 attendu', n; end if;
  select count(*) into n from public.budget_deposits;
  if n <> 1 then raise exception 'Le couple voit % acompte(s), 1 attendu', n; end if;
  update public.budget_posts set planned_cents = 120000 where id = '40000000-0000-4000-8000-000000000001';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'Le couple n''a pas pu modifier son budget'; end if;
  raise notice 'OK couple budget : lecture et écriture';
end $$;

reset role;
rollback;
