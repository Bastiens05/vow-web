-- Annulation du compteur d'abonnés payants. Ne pas exécuter depuis cette PR.
-- Remet founder_paying_count et founder_offer_taken aux versions précédentes.

drop function if exists public.subscriber_kpi_counts();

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

create or replace function public.founder_offer_taken()
returns integer
language sql
stable
security definer
set search_path = public
as $$
  select (
    select count(*)::integer
    from public.vendor_billing
    where status = 'active'
      and coalesce(comped, false) = false
  ) + (
    select count(*)::integer
    from public.beta_tester_invites i
    left join public.vendor_billing b on b.vendor_id = i.vendor_id
    where coalesce(i.lifetime_studio, false) = false
      and (
        i.status = 'used'
        or (i.status = 'created' and i.expires_at > now())
      )
      and (
        b.vendor_id is null
        or b.status is distinct from 'active'
        or coalesce(b.comped, false) = true
      )
  );
$$;

revoke all on function public.founder_paying_count() from public;
grant execute on function public.founder_paying_count() to anon, authenticated;
revoke all on function public.founder_offer_taken() from public;
grant execute on function public.founder_offer_taken() to anon, authenticated;

drop function if exists public.vendor_account_is_admin(uuid);
