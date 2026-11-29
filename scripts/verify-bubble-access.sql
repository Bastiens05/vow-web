-- Vendor bubble documents. Empty database, rolled back.
--   createdb vow_vault_rls
--   psql vow_vault_rls -v ON_ERROR_STOP=1 -f scripts/verify-bubble-access.sql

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

create schema if not exists storage;
create table storage.buckets (id text primary key, name text, public boolean);
create table storage.objects (
  id uuid primary key default gen_random_uuid(),
  bucket_id text,
  name text
);
create or replace function storage.foldername(object_name text)
returns text[] language sql immutable as $$
  select string_to_array(object_name, '/');
$$;
alter table storage.objects enable row level security;
grant usage on schema storage to authenticated;
grant select, insert, delete on storage.objects to authenticated;

create type public.app_role as enum ('vendor', 'couple');
create type public.vendor_category as enum ('photographer', 'dj', 'caterer');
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

create or replace function public.is_wedding_couple(wid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.wedding_members
    where wedding_id = wid and user_id = auth.uid() and member_role = 'couple'
  );
$$;
create or replace function public.is_wedding_vendor(wid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.wedding_members
    where wedding_id = wid and user_id = auth.uid() and member_role = 'vendor'
  );
$$;
create or replace function public.storage_wedding_id(object_name text)
returns uuid language sql stable as $$
  select case
    when (storage.foldername(object_name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      then ((storage.foldername(object_name))[1])::uuid
    else null
  end;
$$;

\ir ../supabase/migrations/20261129193000_vendor_bubbles.sql

do $$
begin
  if exists (
    select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and pg_get_functiondef(p.oid) ilike '%delete from storage.objects%'
      and p.proname like '%bubble%'
  ) then
    raise exception 'La migration supprime des objets storage en SQL';
  end if;
end $$;

insert into public.profiles (id) values
  ('10000000-0000-4000-8000-000000000001'),
  ('10000000-0000-4000-8000-000000000002'),
  ('10000000-0000-4000-8000-000000000003'),
  ('10000000-0000-4000-8000-000000000004');
insert into public.weddings (id) values ('11111111-1111-4111-8111-111111111111');
insert into public.wedding_members (wedding_id, user_id, member_role) values
  ('11111111-1111-4111-8111-111111111111', '10000000-0000-4000-8000-000000000001', 'couple'),
  ('11111111-1111-4111-8111-111111111111', '10000000-0000-4000-8000-000000000002', 'vendor'),
  ('11111111-1111-4111-8111-111111111111', '10000000-0000-4000-8000-000000000003', 'vendor'),
  ('11111111-1111-4111-8111-111111111111', '10000000-0000-4000-8000-000000000004', 'vendor');
insert into public.vendor_profiles (user_id, category) values
  ('10000000-0000-4000-8000-000000000002', 'photographer'),
  ('10000000-0000-4000-8000-000000000003', 'dj'),
  ('10000000-0000-4000-8000-000000000004', 'caterer');

insert into public.bubble_documents (id, wedding_id, vendor_user_id, kind, title, file_name, storage_path, amount_cents, status)
values (
  '40000000-0000-4000-8000-000000000001',
  '11111111-1111-4111-8111-111111111111',
  '10000000-0000-4000-8000-000000000002',
  'quote',
  'Devis',
  'devis.pdf',
  '11111111-1111-4111-8111-111111111111/10000000-0000-4000-8000-000000000002/devis.pdf',
  120000,
  'to_sign'
);
insert into storage.objects (bucket_id, name) values (
  'vendor-bubbles',
  '11111111-1111-4111-8111-111111111111/10000000-0000-4000-8000-000000000002/devis.pdf'
);

set role authenticated;

select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000003', true);
do $$
declare n int;
begin
  select count(*) into n from public.bubble_documents;
  if n <> 0 then raise exception 'Le DJ lit % document(s)', n; end if;
  select count(*) into n from storage.objects;
  if n <> 0 then raise exception 'Le DJ lit % fichier(s)', n; end if;
  raise notice 'OK DJ : 0';
end $$;

select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000004', true);
do $$
declare n int;
begin
  select count(*) into n from public.bubble_documents;
  if n <> 0 then raise exception 'Le traiteur lit le devis du photographe'; end if;
  raise notice 'OK traiteur : 0';
end $$;

select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000002', true);
do $$
declare n int;
begin
  select count(*) into n from public.bubble_documents;
  if n <> 1 then raise exception 'Le photographe voit % document(s)', n; end if;
  select count(*) into n from storage.objects;
  if n <> 1 then raise exception 'Le photographe voit % fichier(s)', n; end if;
  raise notice 'OK photographe';
end $$;

select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', true);
do $$
declare n int;
begin
  select count(*) into n from public.bubble_documents;
  if n <> 1 then raise exception 'Le couple voit % document(s)', n; end if;
  select count(*) into n from storage.objects;
  if n <> 1 then raise exception 'Le couple voit % fichier(s)', n; end if;
  raise notice 'OK couple';
end $$;

reset role;
rollback;
