-- Annulation de la période d'abonnement. Ne pas exécuter depuis l'agent.

alter table public.vendor_billing
  drop constraint if exists vendor_billing_interval;

alter table public.vendor_billing
  drop column if exists billing_interval;
