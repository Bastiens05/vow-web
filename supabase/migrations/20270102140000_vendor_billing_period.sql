-- Période d'abonnement Stripe. Fichier seulement : ne pas appliquer depuis l'agent.
alter table public.vendor_billing
  add column if not exists current_period_end timestamptz,
  add column if not exists cancel_at_period_end boolean not null default false,
  add column if not exists cancel_at timestamptz;

create table if not exists public.stripe_webhook_events (
  id text primary key,
  received_at timestamptz not null default now()
);

alter table public.stripe_webhook_events enable row level security;
