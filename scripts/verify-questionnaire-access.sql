-- Questionnaires: a vendor sees only their own, never the couple's draft.
-- Empty database, rolled back.
--   createdb vow_questions_rls
--   psql vow_questions_rls -v ON_ERROR_STOP=1 -f scripts/verify-questionnaire-access.sql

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
  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'weddings') then
    raise exception 'Refus : cette base a déjà le schéma VOW. Utilisez une base vide.';
  end if;
end $$;

create schema if not exists auth;
create or replace function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid;
$$;

grant authenticated to current_user;
grant anon to current_user;
grant usage on schema public to authenticated, anon;

create type public.app_role as enum ('vendor', 'couple');
create type public.vendor_category as enum ('photographer', 'dj', 'caterer', 'florist');

create table public.profiles (id uuid primary key);
create table public.weddings (id uuid primary key);
create table public.wedding_members (
  wedding_id uuid not null references public.weddings (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  member_role public.app_role not null,
  primary key (wedding_id, user_id)
);
create table public.vendor_profiles (
  id uuid primary key,
  user_id uuid not null unique references public.profiles (id) on delete cascade,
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

create or replace function public.owns_vendor(vid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.vendor_profiles where id = vid and user_id = auth.uid());
$$;

create table public.questionnaires (
  id uuid primary key,
  wedding_id uuid not null references public.weddings (id) on delete cascade,
  vendor_id uuid not null references public.vendor_profiles (id) on delete cascade,
  title text not null,
  status text not null default 'draft',
  created_at timestamptz not null default now()
);
create table public.questionnaire_items (
  id uuid primary key,
  questionnaire_id uuid not null references public.questionnaires (id) on delete cascade,
  prompt text not null,
  answer text not null default '',
  sort_order integer not null default 0
);

alter table public.questionnaires enable row level security;
alter table public.questionnaire_items enable row level security;
grant select, insert, update, delete on public.questionnaires, public.questionnaire_items to authenticated;

\ir ../supabase/migrations/20261129160000_questionnaire_fields.sql

create policy questionnaire_items_write on public.questionnaire_items
  for update to authenticated
  using (
    exists (
      select 1 from public.questionnaires q
      where q.id = questionnaire_id
        and public.owns_vendor(q.vendor_id)
        and public.is_wedding_vendor(q.wedding_id)
    )
  )
  with check (
    exists (
      select 1 from public.questionnaires q
      where q.id = questionnaire_id
        and public.owns_vendor(q.vendor_id)
        and public.is_wedding_vendor(q.wedding_id)
    )
  );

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
insert into public.vendor_profiles (id, user_id, category) values
  ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000002', 'photographer'),
  ('20000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000003', 'caterer'),
  ('20000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000004', 'dj');

insert into public.questionnaires (id, wedding_id, vendor_id, title, status) values (
  '30000000-0000-4000-8000-000000000001',
  '11111111-1111-4111-8111-111111111111',
  '20000000-0000-4000-8000-000000000002',
  'Avant le mariage',
  'sent'
);
insert into public.questionnaire_items (id, questionnaire_id, prompt, answer, field_type) values (
  '30000000-0000-4000-8000-000000000010',
  '30000000-0000-4000-8000-000000000001',
  'Où se passent les préparatifs ?',
  'réponse envoyée',
  'text'
);
insert into public.questionnaire_drafts (item_id, wedding_id, body) values (
  '30000000-0000-4000-8000-000000000010',
  '11111111-1111-4111-8111-111111111111',
  'brouillon secret'
);

set role authenticated;

select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000004', true);
do $$
declare n int;
begin
  select count(*) into n from public.questionnaires;
  if n <> 0 then raise exception 'Le DJ lit % questionnaire(s)', n; end if;
  select count(*) into n from public.questionnaire_drafts;
  if n <> 0 then raise exception 'Le DJ lit % brouillon(s)', n; end if;
  raise notice 'OK DJ : 0';
end $$;

select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000003', true);
do $$
declare n int;
begin
  select count(*) into n from public.questionnaires;
  if n <> 0 then raise exception 'Le traiteur lit le questionnaire du photographe (% )', n; end if;
  select count(*) into n from public.questionnaire_items;
  if n <> 0 then raise exception 'Le traiteur lit % réponse(s)', n; end if;
  raise notice 'OK autre prestataire : 0';
end $$;

select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000002', true);
do $$
declare
  n int;
  seen text;
begin
  select count(*) into n from public.questionnaires;
  if n <> 1 then raise exception 'Le photographe voit % questionnaire(s)', n; end if;
  select count(*) into n from public.questionnaire_drafts;
  if n <> 0 then raise exception 'Le photographe lit le brouillon (% )', n; end if;
  select answer into seen from public.questionnaire_items;
  if seen is distinct from 'réponse envoyée' then raise exception 'Réponse photographe : %', seen; end if;
  if seen ilike '%brouillon secret%' then raise exception 'Le photographe voit le brouillon dans la réponse'; end if;
  update public.questionnaire_items set answer = 'piraté' where id = '30000000-0000-4000-8000-000000000010';
  raise notice 'OK photographe : ses réponses, pas le brouillon';
end $$;

reset role;
do $$
declare seen text;
begin
  select answer into seen from public.questionnaire_items where id = '30000000-0000-4000-8000-000000000010';
  if seen is distinct from 'réponse envoyée' then raise exception 'Le photographe a écrasé la réponse : %', seen; end if;
  raise notice 'OK réponse protégée';
end $$;

set role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', true);
do $$
declare seen text;
begin
  select body into seen from public.questionnaire_drafts;
  if seen is distinct from 'brouillon secret' then raise exception 'Brouillon couple : %', seen; end if;
  raise notice 'OK couple : brouillon';
end $$;

reset role;
rollback;
