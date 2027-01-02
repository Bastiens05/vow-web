-- Annulation de l'essai d'un mois. Ne pas exécuter depuis l'agent.
-- Remet start_vendor_trial à 14 jours. Les dates déjà prolongées ne sont pas raccourcies.

create or replace function public.start_vendor_trial()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.vendor_billing (vendor_id, status, trial_ends_at, trial_started_at, plan)
  values (new.id, 'trialing', now() + interval '14 days', now(), 'pro')
  on conflict (vendor_id) do nothing;
  return new;
end;
$$;
