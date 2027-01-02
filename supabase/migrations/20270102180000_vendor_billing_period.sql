-- Période d'abonnement Stripe. Additif et idempotent. Fichier seulement : ne pas appliquer depuis l'agent.
alter table public.vendor_billing
  add column if not exists current_period_end timestamptz,
  add column if not exists cancel_at_period_end boolean not null default false,
  add column if not exists cancel_at timestamptz;

create table if not exists public.stripe_webhook_events (
  id text primary key,
  received_at timestamptz not null default now()
);

alter table public.stripe_webhook_events enable row level security;

create or replace function public.sync_own_vendor_billing(p_patch jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  vid uuid;
begin
  select id into vid from public.vendor_profiles where user_id = auth.uid();
  if vid is null then
    raise exception 'Réservé aux prestataires.';
  end if;
  update public.vendor_billing set
    stripe_customer_id = coalesce(p_patch->>'stripe_customer_id', stripe_customer_id),
    stripe_subscription_id = coalesce(p_patch->>'stripe_subscription_id', stripe_subscription_id),
    status = coalesce(p_patch->>'status', status),
    plan = coalesce(p_patch->>'plan', plan),
    trial_ends_at = coalesce((p_patch->>'trial_ends_at')::timestamptz, trial_ends_at),
    discount_percent = case when p_patch ? 'discount_percent' then (p_patch->>'discount_percent')::integer else discount_percent end,
    updated_at = now()
  where vendor_id = vid;
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'vendor_billing' and column_name = 'current_period_end'
  ) then
    update public.vendor_billing set
      current_period_end = coalesce((p_patch->>'current_period_end')::timestamptz, current_period_end),
      cancel_at_period_end = coalesce((p_patch->>'cancel_at_period_end')::boolean, cancel_at_period_end),
      cancel_at = case when p_patch ? 'cancel_at' then (p_patch->>'cancel_at')::timestamptz else cancel_at end
    where vendor_id = vid;
  end if;
end;
$$;

revoke all on function public.sync_own_vendor_billing(jsonb) from public;
grant execute on function public.sync_own_vendor_billing(jsonb) to authenticated;

-- Compteur fondateurs : comptes payants seulement. Exclut offerts, essais et testeurs pendant les 90 jours gratuits.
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
    and coalesce(comped, false) = false
    and (tester_until is null or tester_until <= now())
    and (free_until is null or free_until <= now())
    and (trial_ends_at is null or trial_ends_at <= now() or stripe_subscription_id is not null);
$$;
