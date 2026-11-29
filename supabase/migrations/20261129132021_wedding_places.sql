-- Replayable. Not applied yet.
-- Ceremony, reception, lodging and preparations, with coordinates.
-- The couple writes. Couple and vendors of the wedding read.

create table if not exists public.wedding_places (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references public.weddings (id) on delete cascade,
  kind text not null,
  label text not null,
  latitude double precision not null,
  longitude double precision not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  constraint wedding_places_kind check (kind in ('ceremony', 'reception', 'lodging', 'preparation')),
  constraint wedding_places_label check (char_length(btrim(label)) between 2 and 200),
  constraint wedding_places_latitude check (latitude between -90 and 90),
  constraint wedding_places_longitude check (longitude between -180 and 180),
  constraint wedding_places_order check (sort_order between 0 and 40)
);

create index if not exists wedding_places_wedding_idx
  on public.wedding_places (wedding_id, sort_order, created_at);

alter table public.wedding_places enable row level security;
grant select, insert, update, delete on public.wedding_places to authenticated;

drop policy if exists wedding_places_select on public.wedding_places;
create policy wedding_places_select on public.wedding_places
  for select to authenticated
  using (public.is_wedding_member(wedding_id));

drop policy if exists wedding_places_insert on public.wedding_places;
create policy wedding_places_insert on public.wedding_places
  for insert to authenticated
  with check (public.is_wedding_couple(wedding_id));

drop policy if exists wedding_places_update on public.wedding_places;
create policy wedding_places_update on public.wedding_places
  for update to authenticated
  using (public.is_wedding_couple(wedding_id))
  with check (public.is_wedding_couple(wedding_id));

drop policy if exists wedding_places_delete on public.wedding_places;
create policy wedding_places_delete on public.wedding_places
  for delete to authenticated
  using (public.is_wedding_couple(wedding_id));
