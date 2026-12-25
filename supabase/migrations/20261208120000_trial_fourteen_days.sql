-- Essai Pro : 14 jours, sans carte. Non appliquée tant que la base de production n'est pas migrée.
-- Le code rallonge déjà l'ancien défaut de 7 jours. Cette migration aligne le déclencheur.

create or replace function public.start_vendor_trial()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.vendor_billing (vendor_id, status, trial_ends_at)
  values (new.id, 'trialing', now() + interval '14 days')
  on conflict (vendor_id) do nothing;
  return new;
end;
$$;

create or replace function public.activate_tester_grant(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  normalized text;
  vid uuid;
  kind text;
  granted text;
  until_at timestamptz;
  discount integer;
begin
  if uid is null then
    raise exception 'Authentification requise';
  end if;
  select id into vid from public.vendor_profiles where user_id = uid;
  if vid is null then
    raise exception 'Réservé aux prestataires';
  end if;
  select lower(email) into normalized from public.profiles where id = uid;
  select g.grant_type, g.plan, g.free_until, g.discount_percent
    into kind, granted, until_at, discount
  from public.tester_grants g
  where g.id = p_id and g.email = normalized and g.status = 'invited';
  if kind is null then
    raise exception 'Invitation introuvable';
  end if;
  if kind = 'tester' then
    until_at := now() + interval '1 year';
  else
    until_at := null;
    discount := null;
  end if;
  update public.tester_grants
    set status = 'accepted',
        accepted_at = coalesce(accepted_at, now()),
        vendor_id = vid,
        free_until = until_at
    where id = p_id and status = 'invited';
  update public.vendor_billing
    set plan = granted,
        status = 'active',
        comped = true,
        tester_until = case when kind = 'lifetime' then null else until_at end,
        free_until = case when kind = 'lifetime' then null else until_at end,
        discount_percent = case when kind = 'lifetime' then null else discount end
    where vendor_id = vid;
  if not found then
    insert into public.vendor_billing (vendor_id, status, trial_ends_at, plan, comped, tester_until, free_until, discount_percent)
    values (
      vid,
      'active',
      now() + interval '14 days',
      granted,
      true,
      case when kind = 'lifetime' then null else until_at end,
      case when kind = 'lifetime' then null else until_at end,
      case when kind = 'lifetime' then null else discount end
    );
  end if;
  update public.grant_notices
    set activated_at = coalesce(activated_at, now())
    where grant_id = p_id and user_id = uid;
end;
$$;
