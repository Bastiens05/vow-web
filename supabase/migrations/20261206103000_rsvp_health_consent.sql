-- À RELIRE. Ne pas appliquer avant l'accord de Bastien.
-- Preuve du consentement santé sur la réponse RSVP.
-- Sans case cochée, le régime et les allergies ne sont pas enregistrés.

alter table public.rsvp_answers
  add column if not exists allergens text not null default '';

alter table public.rsvp_answers
  add column if not exists health_consent boolean not null default false;

alter table public.rsvp_answers
  drop constraint if exists rsvp_answers_allergens_len;

alter table public.rsvp_answers
  add constraint rsvp_answers_allergens_len check (char_length(allergens) <= 200);

drop function if exists public.submit_rsvp(text, text, boolean, text);

create or replace function public.submit_rsvp(
  p_token text,
  p_name text,
  p_attending boolean,
  p_diet text,
  p_allergens text default '',
  p_consent boolean default false
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  page public.rsvp_pages%rowtype;
  answers integer;
  clean_name text := btrim(coalesce(p_name, ''));
  allowed boolean := coalesce(p_consent, false);
  clean_diet text := case when allowed then left(btrim(coalesce(p_diet, '')), 200) else '' end;
  clean_allergens text := case when allowed then left(btrim(coalesce(p_allergens, '')), 200) else '' end;
  visible text := left(btrim(concat_ws(' · ', nullif(clean_diet, ''), nullif(clean_allergens, ''))), 200);
  lowered text := lower(visible);
  diet_code text := 'none';
  allergen_codes text[] := '{}';
  v_guest_id uuid;
  coming boolean := coalesce(p_attending, false);
begin
  if char_length(clean_name) < 2 then
    raise exception 'Indiquez votre nom';
  end if;
  select * into page from public.rsvp_pages where token = p_token and enabled;
  if not found then
    raise exception 'Ce lien ne répond plus';
  end if;

  if allowed then
    if lowered ~ 'v[ée]g[ée]tarien' or lowered ~ 'vegetarian' then
      diet_code := 'vegetarian';
    elsif lowered ~ 'v[ée]gan' or lowered = 'vegan' then
      diet_code := 'vegan';
    elsif lowered ~ 'halal' then
      diet_code := 'halal';
    elsif lowered ~ 'casher' or lowered ~ 'kosher' then
      diet_code := 'kosher';
    elsif lowered ~ 'sans porc' or lowered ~ 'no pork' then
      diet_code := 'no_pork';
    elsif lowered ~ 'enfant' or lowered = 'child' then
      diet_code := 'child';
    end if;
    if lowered ~ 'gluten' then
      allergen_codes := array['gluten'];
    end if;
  end if;

  if exists (
    select 1 from public.rsvp_answers a
    where a.wedding_id = page.wedding_id and lower(btrim(a.full_name)) = lower(clean_name)
  ) then
    update public.rsvp_answers
      set attending = coming,
          diet = clean_diet,
          allergens = clean_allergens,
          health_consent = allowed
      where wedding_id = page.wedding_id and lower(btrim(full_name)) = lower(clean_name);
  else
    select count(*) into answers from public.rsvp_answers where wedding_id = page.wedding_id;
    if answers >= 400 then
      raise exception 'La liste est complète';
    end if;
    insert into public.rsvp_answers (wedding_id, full_name, attending, diet, allergens, health_consent)
    values (page.wedding_id, clean_name, coming, clean_diet, clean_allergens, allowed);
  end if;

  if coming then
    select g.id into v_guest_id
    from public.guests g
    where g.wedding_id = page.wedding_id and lower(btrim(g.full_name)) = lower(clean_name)
    limit 1;
    if v_guest_id is null then
      insert into public.guests (wedding_id, full_name, dietary)
      values (page.wedding_id, clean_name, visible)
      returning id into v_guest_id;
    else
      update public.guests set dietary = visible where id = v_guest_id;
    end if;
    update public.guest_diets
      set diet = diet_code,
          allergens = allergen_codes,
          updated_at = now()
      where guest_id = v_guest_id;
    if not found and allowed then
      insert into public.guest_diets (guest_id, wedding_id, full_name, diet, allergens)
      values (v_guest_id, page.wedding_id, clean_name, diet_code, allergen_codes);
    end if;
  end if;
  return true;
end;
$$;

revoke all on function public.submit_rsvp(text, text, boolean, text, text, boolean) from public;
grant execute on function public.submit_rsvp(text, text, boolean, text, text, boolean) to anon, authenticated;
