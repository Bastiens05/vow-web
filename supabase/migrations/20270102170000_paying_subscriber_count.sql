-- Compteurs d'abonnés réels : uniquement les abonnements payants.
-- Exclut les accès offerts, les essais, les testeurs 90 jours et les comptes admin.
-- Fichier de migration seulement : ne pas appliquer depuis cette PR.
-- Réversible : voir supabase/rollbacks/20270102170000_paying_subscriber_count.sql

create or replace function public.vendor_account_is_admin(p_vendor_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.vendor_profiles v
    join public.profiles p on p.id = v.user_id
    where v.id = p_vendor_id
      and (
        exists (select 1 from public.admins a where a.user_id = p.id)
        or exists (select 1 from public.admin_emails e where e.email = lower(p.email))
      )
  );
$$;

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
  select public.founder_paying_count() + (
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
        or public.vendor_account_is_admin(b.vendor_id)
      )
  );
$$;

create or replace function public.subscriber_kpi_counts()
returns table (paying integer, offered integer, testers integer)
language sql
stable
security definer
set search_path = public
as $$
  select
    public.founder_paying_count() as paying,
    (
      select count(*)::integer
      from public.vendor_billing b
      where coalesce(b.comped, false) = true
    ) as offered,
    (
      select count(*)::integer
      from public.vendor_billing b
      where b.status = 'tester'
        and coalesce(b.comped, false) = false
        and not public.vendor_account_is_admin(b.vendor_id)
    ) as testers;
$$;

revoke all on function public.vendor_account_is_admin(uuid) from public, anon, authenticated;
revoke all on function public.founder_paying_count() from public;
grant execute on function public.founder_paying_count() to anon, authenticated;
revoke all on function public.founder_offer_taken() from public;
grant execute on function public.founder_offer_taken() to anon, authenticated;
revoke all on function public.subscriber_kpi_counts() from public, anon;
grant execute on function public.subscriber_kpi_counts() to authenticated;
