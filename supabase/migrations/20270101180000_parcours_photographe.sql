-- Parcours photographe : prospect manuel, essai Pro 14 jours.
-- Fichier de migration uniquement. Ne pas appliquer depuis l'aperçu :
-- preview et production partagent la base.

create or replace function public.create_manual_lead(
  p_names text,
  p_email text,
  p_phone text default '',
  p_wedding_date date default null,
  p_place text default '',
  p_message text default ''
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  vid uuid;
  lead_id uuid;
  clean_email text := lower(btrim(coalesce(p_email, '')));
begin
  if uid is null then
    raise exception 'Authentification requise';
  end if;
  select id into vid from public.vendor_profiles where user_id = uid;
  if vid is null then
    raise exception 'Réservé au prestataire';
  end if;
  if char_length(btrim(coalesce(p_names, ''))) < 2 then
    raise exception 'Indiquez les noms du couple';
  end if;
  if clean_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'Indiquez un e-mail valide';
  end if;
  if p_message is not null and char_length(p_message) > 2000 then
    raise exception 'Le message est trop long';
  end if;
  insert into public.leads (vendor_id, full_names, email, phone, wedding_date, place, message, status)
  values (
    vid,
    left(btrim(p_names), 160),
    clean_email,
    left(btrim(coalesce(p_phone, '')), 40),
    p_wedding_date,
    left(btrim(coalesce(p_place, '')), 160),
    left(btrim(coalesce(p_message, '')), 2000),
    'nouvelle'
  )
  returning id into lead_id;
  return lead_id;
end;
$$;

revoke all on function public.create_manual_lead(text, text, text, date, text, text) from public, anon;
grant execute on function public.create_manual_lead(text, text, text, date, text, text) to authenticated;

create or replace function public.start_vendor_trial()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.vendor_billing (vendor_id, status, trial_ends_at, plan)
  values (new.id, 'trialing', now() + interval '14 days', 'pro')
  on conflict (vendor_id) do nothing;
  return new;
end;
$$;

update public.vendor_billing
set plan = 'pro'
where status = 'trialing'
  and plan = 'essentiel';
