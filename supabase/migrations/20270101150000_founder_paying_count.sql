-- Compteur public des prestataires payants, pour l'offre fondateurs. Idempotent. Non appliqué.

create or replace function public.founder_paying_count()
returns integer
language sql
stable
security definer
set search_path = public
as $$
  select count(*)::integer
  from public.vendor_billing
  where status = 'active'
    and coalesce(comped, false) = false;
$$;

revoke all on function public.founder_paying_count() from public;
grant execute on function public.founder_paying_count() to anon, authenticated;
