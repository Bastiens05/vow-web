-- Régimes et allergènes : consentement explicite du couple, usage restauration uniquement.
-- Idempotente. Non appliquée sur la base partagée preview/production.

create or replace function public.submit_rsvp(
  p_token text,
  p_name text,
  p_attending boolean,
  p_diet text
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  page public.rsvp_pages%rowtype;
  answers integer;
  consent boolean := false;
  diet text := '';
begin
  if char_length(btrim(coalesce(p_name, ''))) < 2 then
    raise exception 'Indiquez votre nom';
  end if;
  select * into page from public.rsvp_pages where token = p_token and enabled;
  if not found then
    raise exception 'Ce lien ne répond plus';
  end if;
  select count(*) into answers from public.rsvp_answers where wedding_id = page.wedding_id;
  if answers >= 400 then
    raise exception 'La liste est complète';
  end if;
  select coalesce((facts -> 'healthConsent' ->> 'granted')::boolean, false)
    into consent
    from public.wedding_profile
   where wedding_id = page.wedding_id;
  if consent then
    diet := left(btrim(coalesce(p_diet, '')), 200);
  end if;
  insert into public.rsvp_answers (wedding_id, full_name, attending, diet)
  values (page.wedding_id, btrim(p_name), coalesce(p_attending, false), diet);
  if coalesce(p_attending, false) then
    insert into public.guests (wedding_id, full_name, dietary)
    values (page.wedding_id, btrim(p_name), diet);
  end if;
  return true;
end;
$$;

revoke all on function public.submit_rsvp(text, text, boolean, text) from public;
grant execute on function public.submit_rsvp(text, text, boolean, text) to anon, authenticated;

create or replace function public.rsvp_health_ready()
returns boolean
language sql
stable
as $$
  select true;
$$;

revoke all on function public.rsvp_health_ready() from public;
grant execute on function public.rsvp_health_ready() to anon, authenticated;
