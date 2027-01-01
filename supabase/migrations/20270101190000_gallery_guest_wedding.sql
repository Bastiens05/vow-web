-- Signed-out guest links can read the couple names and wedding date with the catalog.
create or replace function public.gallery_guest_catalog(p_token text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  wedding uuid;
  payload text;
  catalog jsonb;
  one text;
  two text;
  day date;
begin
  if p_token is null or length(p_token) < 20 then
    return null;
  end if;
  wedding := split_part(p_token, '.', 1)::uuid;
  select substr(t.file_url, 10) into payload
  from public.delivery_tracks t
  where t.wedding_id = wedding
    and t.file_url like 'RLPHOTOS:%'
  limit 1;
  if payload is null then
    return null;
  end if;
  catalog := payload::jsonb;
  if coalesce(catalog->>'guestToken', '') <> p_token then
    return null;
  end if;
  select w.partner_one_name, w.partner_two_name, w.wedding_date
    into one, two, day
  from public.weddings w
  where w.id = wedding;
  return jsonb_build_object(
    'weddingId', wedding,
    'catalog', catalog,
    'partnerOneName', one,
    'partnerTwoName', two,
    'weddingDate', day
  );
end;
$$;

revoke all on function public.gallery_guest_catalog(text) from public;
grant execute on function public.gallery_guest_catalog(text) to anon, authenticated;
