-- Candidatures publiques au programme testeurs.
-- Fichier de migration seulement : ne pas appliquer depuis cette PR.
-- Réversible : voir supabase/rollbacks/20270102191000_tester_applications.sql

create table if not exists public.tester_applications (
  id uuid primary key default gen_random_uuid(),
  first_name text not null,
  last_name text not null,
  trade text not null default 'photographer',
  city text not null,
  email text not null,
  website text not null default '',
  weddings_per_year text not null,
  why text not null default '',
  status text not null default 'nouvelle',
  invite_id uuid references public.beta_tester_invites (id) on delete set null,
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  constraint tester_applications_status check (status in ('nouvelle', 'invitee', 'refusee')),
  constraint tester_applications_email_format check (email = lower(email) and position('@' in email) > 1),
  constraint tester_applications_name_len check (char_length(first_name) between 1 and 80 and char_length(last_name) between 1 and 80),
  constraint tester_applications_city_len check (char_length(city) between 2 and 120),
  constraint tester_applications_why_len check (char_length(why) <= 300),
  constraint tester_applications_website_len check (char_length(website) <= 200)
);

create index if not exists tester_applications_status_idx
  on public.tester_applications (status, created_at desc);
create index if not exists tester_applications_email_idx
  on public.tester_applications (email, created_at desc);

create table if not exists public.tester_application_notices (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.tester_applications (id) on delete cascade,
  body text not null,
  href text not null default '/admin/testeurs?onglet=candidatures',
  created_at timestamptz not null default now(),
  constraint tester_application_notices_body_len check (char_length(body) between 1 and 500)
);

create table if not exists public.tester_application_notice_reads (
  notice_id uuid not null references public.tester_application_notices (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  read_at timestamptz not null default now(),
  primary key (notice_id, user_id)
);

alter table public.tester_applications enable row level security;
alter table public.tester_application_notices enable row level security;
alter table public.tester_application_notice_reads enable row level security;

revoke all on table public.tester_applications from public, anon;
revoke all on table public.tester_application_notices from public, anon;
revoke all on table public.tester_application_notice_reads from public, anon;
grant select on table public.tester_applications to authenticated;
grant select on table public.tester_application_notices to authenticated;
grant select on table public.tester_application_notice_reads to authenticated;

create policy tester_applications_admin on public.tester_applications
  for select to authenticated
  using (public.is_admin());

create policy tester_application_notices_admin on public.tester_application_notices
  for select to authenticated
  using (public.is_admin());

create policy tester_application_notice_reads_admin on public.tester_application_notice_reads
  for select to authenticated
  using (user_id = (select auth.uid()) and public.is_admin());

create or replace function public.tester_places_remaining()
returns integer
language sql
stable
security definer
set search_path = public
as $$
  select greatest(0, 20 - public.beta_tester_places_taken());
$$;

create or replace function public.submit_tester_application(
  p_first_name text,
  p_last_name text,
  p_trade text,
  p_city text,
  p_email text,
  p_website text,
  p_weddings text,
  p_why text,
  p_consent boolean
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  application_id uuid;
  clean_email text := lower(btrim(coalesce(p_email, '')));
  remaining integer;
begin
  if not coalesce(p_consent, false) then
    raise exception 'Acceptez la politique de confidentialité';
  end if;
  remaining := public.tester_places_remaining();
  if remaining <= 0 then
    raise exception 'Liste d''attente';
  end if;
  if clean_email is null or position('@' in clean_email) <= 1 then
    raise exception 'Indiquez un e-mail valide';
  end if;
  if exists (
    select 1 from public.tester_applications
    where email = clean_email and created_at > now() - interval '1 hour'
  ) then
    raise exception 'Une candidature a déjà été envoyée récemment';
  end if;
  insert into public.tester_applications (
    first_name, last_name, trade, city, email, website, weddings_per_year, why
  )
  values (
    left(btrim(coalesce(p_first_name, '')), 80),
    left(btrim(coalesce(p_last_name, '')), 80),
    coalesce(nullif(btrim(p_trade), ''), 'photographer'),
    left(btrim(coalesce(p_city, '')), 120),
    clean_email,
    left(btrim(coalesce(p_website, '')), 200),
    left(btrim(coalesce(p_weddings, '')), 20),
    left(btrim(coalesce(p_why, '')), 300)
  )
  returning id into application_id;
  insert into public.tester_application_notices (application_id, body)
  values (application_id, left('Nouvelle candidature testeur · ' || clean_email, 500));
  return application_id;
end;
$$;

create or replace function public.refuse_tester_application(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Réservé aux administrateurs';
  end if;
  update public.tester_applications
    set status = 'refusee', decided_at = now()
    where id = p_id and status = 'nouvelle';
end;
$$;

create or replace function public.mark_tester_application_invited(p_id uuid, p_invite uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Réservé aux administrateurs';
  end if;
  update public.tester_applications
    set status = 'invitee', invite_id = p_invite, decided_at = now()
    where id = p_id and status = 'nouvelle';
end;
$$;

create or replace function public.purge_tester_applications(p_program_ends_at date)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  removed integer;
begin
  if p_program_ends_at is null then
    return 0;
  end if;
  if now() < (p_program_ends_at + interval '6 months') then
    return 0;
  end if;
  delete from public.tester_applications
    where status in ('nouvelle', 'refusee');
  get diagnostics removed = row_count;
  return removed;
end;
$$;

create or replace function public.mark_tester_application_notices_seen()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null or not public.is_admin() then
    return;
  end if;
  insert into public.tester_application_notice_reads (notice_id, user_id)
  select n.id, uid
  from public.tester_application_notices n
  where not exists (
    select 1 from public.tester_application_notice_reads r
    where r.notice_id = n.id and r.user_id = uid
  );
end;
$$;

revoke all on function public.tester_places_remaining() from public;
grant execute on function public.tester_places_remaining() to anon, authenticated;
revoke all on function public.submit_tester_application(text, text, text, text, text, text, text, text, boolean) from public;
grant execute on function public.submit_tester_application(text, text, text, text, text, text, text, text, boolean) to anon, authenticated;
revoke all on function public.refuse_tester_application(uuid) from public, anon;
grant execute on function public.refuse_tester_application(uuid) to authenticated;
revoke all on function public.mark_tester_application_invited(uuid, uuid) from public, anon;
grant execute on function public.mark_tester_application_invited(uuid, uuid) to authenticated;
revoke all on function public.purge_tester_applications(date) from public, anon, authenticated;
grant execute on function public.purge_tester_applications(date) to service_role;
revoke all on function public.mark_tester_application_notices_seen() from public, anon;
grant execute on function public.mark_tester_application_notices_seen() to authenticated;
