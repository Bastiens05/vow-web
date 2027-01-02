-- Essai Pro d'un mois. Fichier seulement : ne pas appliquer depuis l'agent.
-- Les essais de 14 jours encore en cours passent à un mois à compter de leur début.
-- Les comptes sans trial_started_at ne sont jamais bloqués.

create or replace function public.start_vendor_trial()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.vendor_billing (vendor_id, status, trial_ends_at, trial_started_at, plan)
  values (new.id, 'trialing', now() + interval '1 month', now(), 'pro')
  on conflict (vendor_id) do nothing;
  return new;
end;
$$;

update public.vendor_billing
set trial_ends_at = trial_started_at + interval '1 month'
where status = 'trialing'
  and trial_started_at is not null
  and trial_ends_at is not null
  and trial_ends_at > now()
  and stripe_subscription_id is null
  and trial_ends_at < trial_started_at + interval '1 month';
