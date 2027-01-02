-- Période mensuelle ou annuelle de l'abonnement synchronisé. Fichier seulement : ne pas appliquer depuis l'agent.
-- Additive et idempotente.
-- Réversible : supabase/rollbacks/20270102222000_billing_interval.sql

alter table public.vendor_billing
  add column if not exists billing_interval text;

alter table public.vendor_billing
  drop constraint if exists vendor_billing_interval;

alter table public.vendor_billing
  add constraint vendor_billing_interval check (billing_interval is null or billing_interval in ('month', 'year'));
