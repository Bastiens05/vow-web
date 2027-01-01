-- Date de mariage facultative : sans date, on stocke NULL (jamais le jour de création).
-- Ne pas appliquer automatiquement en production depuis cette PR : fichier de migration seulement.

alter table public.weddings alter column wedding_date drop not null;

drop function if exists public.create_wedding(text, text, date, text, text, text, text);

create function public.create_wedding(
  p_partner_one text,
  p_partner_two text,
  p_wedding_date date,
  p_venue_name text,
  p_venue_city text,
  p_partner_one_last text default null,
  p_partner_two_last text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  account_role public.app_role;
  wid uuid;
begin
  if uid is null then
    raise exception 'Authentification requise';
  end if;

  select role into account_role from public.profiles where id = uid;
  if account_role is distinct from 'vendor' then
    raise exception 'Seuls les prestataires peuvent créer un mariage';
  end if;

  if char_length(btrim(coalesce(p_partner_one, ''))) < 2
    or char_length(btrim(coalesce(p_partner_two, ''))) < 2 then
    raise exception 'Indiquez les deux prénoms';
  end if;

  insert into public.weddings (
    created_by,
    partner_one_name,
    partner_one_last_name,
    partner_two_name,
    partner_two_last_name,
    wedding_date,
    venue_name,
    venue_city
  )
  values (
    uid,
    btrim(p_partner_one),
    public.blank_last_name(p_partner_one_last),
    btrim(p_partner_two),
    public.blank_last_name(p_partner_two_last),
    p_wedding_date,
    btrim(coalesce(p_venue_name, '')),
    btrim(coalesce(p_venue_city, ''))
  )
  returning id into wid;

  insert into public.wedding_members (wedding_id, user_id, member_role)
  values (wid, uid, 'vendor');

  return wid;
end;
$$;

grant execute on function public.create_wedding(text, text, date, text, text, text, text) to authenticated;
