-- Places fondateurs réservées aux testeurs, et offre 3 mois sans prélèvement automatique.
-- Fichier seulement : ne pas appliquer depuis l'agent.
-- claim_founder_seat part de la version PR 115 déjà en base, puis réserve une nouvelle place aux testeurs.
-- vendor_writes_allowed part de la version PR 115 / PR 117, puis ouvre l'écriture pendant l'offre 3 mois.
-- Les abonnés qui ont déjà discount_percent = 30 conservent leur place.
-- Réversible : supabase/rollbacks/20270102221000_founder_testers_switch_offer.sql

create or replace function public.claim_founder_seat(p_vendor_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  bill public.vendor_billing%rowtype;
begin
  if p_vendor_id is null then
    return false;
  end if;
  perform pg_advisory_xact_lock(87201420);
  select * into bill from public.vendor_billing where vendor_id = p_vendor_id for update;
  if not found then
    return false;
  end if;
  if coalesce(bill.comped, false) or public.vendor_account_is_admin(p_vendor_id) then
    return false;
  end if;
  if coalesce(bill.founder_forfeited, false) then
    return false;
  end if;
  if bill.status is distinct from 'active' then
    return false;
  end if;
  if exists (
    select 1 from public.founder_seats
    where vendor_id = p_vendor_id and released_at is null
  ) then
    update public.vendor_billing
      set discount_percent = 30
      where vendor_id = p_vendor_id;
    return true;
  end if;
  -- Droits déjà acquis sous l'ancienne rédaction.
  if coalesce(bill.discount_percent, 0) = 30 then
    insert into public.founder_seats (vendor_id, claimed_at, released_at)
    values (p_vendor_id, now(), null)
    on conflict (vendor_id) do update
      set claimed_at = now(), released_at = null;
    return true;
  end if;
  if coalesce(bill.beta_tester, false) = false then
    return false;
  end if;
  if public.founder_paying_count() >= 20 then
    return false;
  end if;
  insert into public.founder_seats (vendor_id, claimed_at, released_at)
  values (p_vendor_id, now(), null)
  on conflict (vendor_id) do update
    set claimed_at = now(), released_at = null;
  update public.vendor_billing
    set discount_percent = 30
    where vendor_id = p_vendor_id;
  return true;
end;
$$;

revoke all on function public.claim_founder_seat(uuid) from public, anon, authenticated;

alter table public.vendor_billing
  add column if not exists switch_offer_until timestamptz;

create table if not exists public.switch_offers (
  id uuid primary key default gen_random_uuid(),
  vendor_id uuid not null references public.vendor_profiles (id) on delete cascade,
  siren text not null,
  plan text not null,
  proof_note text not null,
  status text not null default 'pending',
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  constraint switch_offers_plan check (plan in ('essentiel', 'pro', 'studio')),
  constraint switch_offers_status check (status in ('pending', 'approved', 'rejected')),
  constraint switch_offers_siren check (siren ~ '^[0-9]{9}$')
);

create unique index if not exists switch_offers_siren_used_idx
  on public.switch_offers (siren)
  where status = 'approved';

create unique index if not exists switch_offers_vendor_open_idx
  on public.switch_offers (vendor_id)
  where status in ('pending', 'approved');

alter table public.switch_offers enable row level security;
revoke all on table public.switch_offers from public, anon;
grant select, insert on table public.switch_offers to authenticated;

drop policy if exists switch_offers_owner on public.switch_offers;
create policy switch_offers_owner on public.switch_offers
  for select to authenticated
  using (public.owns_vendor(vendor_id) or public.is_admin());

drop policy if exists switch_offers_insert on public.switch_offers;
create policy switch_offers_insert on public.switch_offers
  for insert to authenticated
  with check (public.owns_vendor(vendor_id) and status = 'pending');

create or replace function public.vendor_writes_allowed()
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  role_name text;
  vendor uuid;
  bill public.vendor_billing%rowtype;
begin
  if uid is null then
    return current_user in ('postgres', 'service_role', 'supabase_admin');
  end if;
  if exists (select 1 from public.admins where user_id = uid) then
    return true;
  end if;
  select role into role_name from public.profiles where id = uid;
  if role_name is distinct from 'vendor' then
    return true;
  end if;
  select id into vendor from public.vendor_profiles where user_id = uid;
  if vendor is null then
    return true;
  end if;
  select * into bill from public.vendor_billing where vendor_id = vendor;
  if bill.vendor_id is null then
    return true;
  end if;
  -- Même règle que 20270102190000 : un compte historique sans essai reste
  -- ouvert, sauf s'il est marqué testeur beta.
  if bill.trial_started_at is null and coalesce(bill.beta_tester, false) = false then
    return true;
  end if;
  if bill.status = 'active' then
    return true;
  end if;
  if bill.status = 'tester' and (bill.tester_until is null or bill.tester_until > now()) then
    return true;
  end if;
  if bill.status = 'trialing' and bill.trial_ends_at > now() then
    return true;
  end if;
  if bill.switch_offer_until is not null and bill.switch_offer_until > now() then
    return true;
  end if;
  return false;
end;
$$;

revoke all on function public.vendor_writes_allowed() from public, anon;
grant execute on function public.vendor_writes_allowed() to authenticated, service_role;

-- Les prestataires peuvent seulement lire leurs offres et en demander une.
-- La décision reste réservée au serveur (service_role).
revoke update, delete, truncate, trigger, references on table public.switch_offers from authenticated;
