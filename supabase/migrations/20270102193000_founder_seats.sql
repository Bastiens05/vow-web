-- Places fondateurs : 20 places, comptées sur les abonnements payants uniquement.
-- Attribution atomique au paiement. Une place prise est conservée tant que l'abonnement
-- reste actif ; elle est perdue après résiliation ou 30 jours d'impayé.
-- Fichier de migration seulement : ne pas appliquer depuis cette PR.
-- Réversible : voir supabase/rollbacks/20270102193000_founder_seats.sql

alter table public.vendor_billing
  add column if not exists founder_unpaid_since timestamptz;

create table if not exists public.founder_seats (
  vendor_id uuid primary key references public.vendor_profiles (id) on delete cascade,
  claimed_at timestamptz not null default now(),
  released_at timestamptz
);

alter table public.founder_seats enable row level security;
revoke all on table public.founder_seats from public, anon, authenticated;

insert into public.founder_seats (vendor_id)
select b.vendor_id
from public.vendor_billing b
where b.status = 'active'
  and coalesce(b.comped, false) = false
  and coalesce(b.discount_percent, 0) = 30
  and coalesce(b.founder_forfeited, false) = false
  and not public.vendor_account_is_admin(b.vendor_id)
on conflict (vendor_id) do nothing;

create or replace function public.founder_paying_count()
returns integer
language sql
stable
security definer
set search_path = public
as $$
  select count(*)::integer
  from public.founder_seats s
  join public.vendor_billing b on b.vendor_id = s.vendor_id
  where s.released_at is null
    and b.status = 'active'
    and coalesce(b.comped, false) = false
    and not public.vendor_account_is_admin(b.vendor_id);
$$;

create or replace function public.founder_offer_taken()
returns integer
language sql
stable
security definer
set search_path = public
as $$
  select public.founder_paying_count();
$$;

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

create or replace function public.release_founder_seat(p_vendor_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform pg_advisory_xact_lock(87201420);
  update public.founder_seats
    set released_at = now()
    where vendor_id = p_vendor_id
      and released_at is null;
  update public.vendor_billing
    set discount_percent = null,
        founder_forfeited = true,
        founder_unpaid_since = null
    where vendor_id = p_vendor_id
      and coalesce(comped, false) = false;
end;
$$;

create or replace function public.forfeit_overdue_founder_discounts()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  rec record;
  forfeited integer := 0;
begin
  for rec in
    select vendor_id
    from public.vendor_billing
    where founder_unpaid_since is not null
      and founder_unpaid_since <= now() - interval '30 days'
      and coalesce(discount_percent, 0) = 30
      and coalesce(comped, false) = false
  loop
    perform public.release_founder_seat(rec.vendor_id);
    forfeited := forfeited + 1;
  end loop;
  return forfeited;
end;
$$;

revoke all on function public.founder_paying_count() from public;
grant execute on function public.founder_paying_count() to anon, authenticated;
revoke all on function public.founder_offer_taken() from public;
grant execute on function public.founder_offer_taken() to anon, authenticated;
revoke all on function public.claim_founder_seat(uuid) from public, anon, authenticated;
revoke all on function public.release_founder_seat(uuid) from public, anon, authenticated;
revoke all on function public.forfeit_overdue_founder_discounts() from public, anon, authenticated;
