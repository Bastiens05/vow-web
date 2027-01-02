-- Annulation des places fondateurs atomiques. Ne pas exécuter depuis cette PR.

drop function if exists public.forfeit_overdue_founder_discounts();
drop function if exists public.release_founder_seat(uuid);
drop function if exists public.claim_founder_seat(uuid);
drop table if exists public.founder_seats;

alter table public.vendor_billing
  drop column if exists founder_unpaid_since;

create or replace function public.founder_paying_count()
returns integer
language sql
stable
security definer
set search_path = public
as $$
  select count(*)::integer
  from public.vendor_billing b
  where b.status = 'active'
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

revoke all on function public.founder_paying_count() from public;
grant execute on function public.founder_paying_count() to anon, authenticated;
revoke all on function public.founder_offer_taken() from public;
grant execute on function public.founder_offer_taken() to anon, authenticated;
