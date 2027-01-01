-- Photos de galerie, dérivés, journal et accès invités. Idempotent. Non appliqué.

create table if not exists public.gallery_photos (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references public.weddings (id) on delete cascade,
  file_name text not null,
  size_bytes bigint not null default 0,
  section text not null default 'Galerie',
  hd_key text not null,
  thumb_key text not null,
  web_key text not null,
  taken_at text not null default '',
  favorite boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.gallery_downloads (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references public.weddings (id) on delete cascade,
  actor text not null,
  detail text not null,
  created_at timestamptz not null default now()
);

alter table public.gallery_photos enable row level security;
alter table public.gallery_downloads enable row level security;

grant select, insert, update, delete on public.gallery_photos to authenticated;
grant select, insert on public.gallery_downloads to authenticated;

drop policy if exists gallery_photos_member on public.gallery_photos;
create policy gallery_photos_member on public.gallery_photos
  for select to authenticated
  using (public.can_read_gallery(wedding_id));

drop policy if exists gallery_photos_photo_write on public.gallery_photos;
create policy gallery_photos_photo_write on public.gallery_photos
  for all to authenticated
  using (public.can_manage_gallery(wedding_id))
  with check (public.can_manage_gallery(wedding_id));

drop policy if exists gallery_photos_couple_favorite on public.gallery_photos;
create policy gallery_photos_couple_favorite on public.gallery_photos
  for update to authenticated
  using (public.is_wedding_couple(wedding_id))
  with check (public.is_wedding_couple(wedding_id));

drop policy if exists gallery_downloads_member on public.gallery_downloads;
create policy gallery_downloads_member on public.gallery_downloads
  for select to authenticated
  using (public.can_read_gallery(wedding_id));

drop policy if exists gallery_downloads_insert on public.gallery_downloads;
create policy gallery_downloads_insert on public.gallery_downloads
  for insert to authenticated
  with check (public.can_read_gallery(wedding_id));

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
  return jsonb_build_object('weddingId', wedding, 'catalog', catalog);
end;
$$;

revoke all on function public.gallery_guest_catalog(text) from public;
grant execute on function public.gallery_guest_catalog(text) to anon, authenticated;
