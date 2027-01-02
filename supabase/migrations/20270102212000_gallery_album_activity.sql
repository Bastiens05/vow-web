-- Favoris d'album, limite photographe, validation, compteurs d'ouverture / vue / téléchargement.
-- Fichier de migration seulement : ne pas appliquer depuis cette PR.

alter table public.gallery_settings
  add column if not exists album_favorite_limit integer not null default 60,
  add column if not exists album_selection_validated_at timestamptz,
  add column if not exists album_selection_validated_by uuid references public.profiles (id);

alter table public.gallery_settings
  drop constraint if exists gallery_settings_album_favorite_limit;
alter table public.gallery_settings
  add constraint gallery_settings_album_favorite_limit check (album_favorite_limit between 1 and 500);

create table if not exists public.gallery_activity (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references public.weddings (id) on delete cascade,
  kind text not null,
  actor text not null default '',
  photo_id uuid,
  created_at timestamptz not null default now(),
  constraint gallery_activity_kind check (kind in ('open', 'view', 'download'))
);

create index if not exists gallery_activity_wedding_kind_idx
  on public.gallery_activity (wedding_id, kind, created_at desc);

alter table public.gallery_activity enable row level security;

grant select, insert on public.gallery_activity to authenticated;
grant select, insert on public.gallery_activity to service_role;

drop policy if exists gallery_activity_read on public.gallery_activity;
create policy gallery_activity_read on public.gallery_activity
  for select to authenticated
  using (public.can_read_gallery(wedding_id));

drop policy if exists gallery_activity_insert on public.gallery_activity;
create policy gallery_activity_insert on public.gallery_activity
  for insert to authenticated
  with check (public.can_read_gallery(wedding_id));

create or replace function public.set_album_favorite_limit(p_wedding uuid, p_limit integer)
returns integer
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.can_manage_gallery(p_wedding) then
    raise exception 'Réservé au photographe';
  end if;
  if p_limit < 1 or p_limit > 500 then
    raise exception 'Limite invalide';
  end if;
  insert into public.gallery_settings (wedding_id, album_favorite_limit)
  values (p_wedding, p_limit)
  on conflict (wedding_id) do update
    set album_favorite_limit = excluded.album_favorite_limit,
        updated_at = now();
  return p_limit;
end;
$$;

create or replace function public.validate_album_selection(p_wedding uuid)
returns timestamptz
language plpgsql
security definer
set search_path = public
as $$
declare
  stamped timestamptz := now();
begin
  if not public.is_wedding_couple(p_wedding) then
    raise exception 'Réservé aux mariés';
  end if;
  insert into public.gallery_settings (wedding_id, album_selection_validated_at, album_selection_validated_by)
  values (p_wedding, stamped, auth.uid())
  on conflict (wedding_id) do update
    set album_selection_validated_at = coalesce(public.gallery_settings.album_selection_validated_at, excluded.album_selection_validated_at),
        album_selection_validated_by = coalesce(public.gallery_settings.album_selection_validated_by, excluded.album_selection_validated_by),
        updated_at = now();
  return stamped;
end;
$$;

revoke all on function public.set_album_favorite_limit(uuid, integer) from public, anon;
grant execute on function public.set_album_favorite_limit(uuid, integer) to authenticated;
revoke all on function public.validate_album_selection(uuid) from public, anon;
grant execute on function public.validate_album_selection(uuid) to authenticated;
