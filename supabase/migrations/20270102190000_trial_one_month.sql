-- Essai Pro d'un mois pour les nouveaux comptes. Fichier seulement : ne pas appliquer depuis l'agent.
-- Les essais déjà ouverts gardent leur date de fin. Les comptes sans trial_started_at ne sont jamais bloqués.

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
