-- Annulation des places testeurs et de l'offre 3 mois. Ne pas exécuter depuis l'agent.
-- Remet claim_founder_seat à la version PR 115.
-- Remet vendor_writes_allowed à la version PR 117 si elle a été appliquée, sinon réappliquer 20270102190000.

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

revoke all on function public.claim_founder_seat(uuid) from public, anon, authenticated;

drop policy if exists switch_offers_insert on public.switch_offers;
drop policy if exists switch_offers_owner on public.switch_offers;
drop table if exists public.switch_offers;

alter table public.vendor_billing
  drop column if exists switch_offer_until;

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
  return false;
end;
$$;

revoke all on function public.vendor_writes_allowed() from public, anon;
grant execute on function public.vendor_writes_allowed() to authenticated, service_role;
