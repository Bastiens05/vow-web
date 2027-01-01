-- Ordre artistique des photos de galerie. Idempotent. Non appliqué depuis l'aperçu.

alter table public.gallery_photos
  add column if not exists position integer not null default 0;

create index if not exists gallery_photos_section_position
  on public.gallery_photos (wedding_id, section, position);

create table if not exists public.gallery_face_consents (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references public.weddings (id) on delete cascade,
  person_name text not null,
  under_fifteen boolean not null default false,
  person_consented_at timestamptz,
  parent_consented_at timestamptz,
  proof text not null default '',
  created_at timestamptz not null default now(),
  keep_until timestamptz not null default (now() + interval '5 years')
);

create table if not exists public.gallery_face_designations (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references public.weddings (id) on delete cascade,
  photo_id uuid not null,
  consent_id uuid not null references public.gallery_face_consents (id) on delete cascade,
  box jsonb not null,
  created_at timestamptz not null default now(),
  delete_after timestamptz not null default (now() + interval '90 days')
);

create table if not exists public.gallery_face_access_log (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references public.weddings (id) on delete cascade,
  actor text not null,
  action text not null,
  created_at timestamptz not null default now()
);

alter table public.gallery_face_consents enable row level security;
alter table public.gallery_face_designations enable row level security;
alter table public.gallery_face_access_log enable row level security;

grant select, insert, update, delete on public.gallery_face_consents to authenticated;
grant select, insert, update, delete on public.gallery_face_designations to authenticated;
grant select, insert on public.gallery_face_access_log to authenticated;

drop policy if exists gallery_face_consents_manage on public.gallery_face_consents;
create policy gallery_face_consents_manage on public.gallery_face_consents
  for all to authenticated
  using (public.can_manage_gallery(wedding_id) or public.is_wedding_couple(wedding_id))
  with check (public.can_manage_gallery(wedding_id) or public.is_wedding_couple(wedding_id));

drop policy if exists gallery_face_designations_manage on public.gallery_face_designations;
create policy gallery_face_designations_manage on public.gallery_face_designations
  for select to authenticated
  using (public.can_read_gallery(wedding_id));

drop policy if exists gallery_face_designations_write on public.gallery_face_designations;
create policy gallery_face_designations_write on public.gallery_face_designations
  for all to authenticated
  using (public.can_manage_gallery(wedding_id))
  with check (public.can_manage_gallery(wedding_id));

drop policy if exists gallery_face_access_read on public.gallery_face_access_log;
create policy gallery_face_access_read on public.gallery_face_access_log
  for select to authenticated
  using (public.can_manage_gallery(wedding_id));

drop policy if exists gallery_face_access_insert on public.gallery_face_access_log;
create policy gallery_face_access_insert on public.gallery_face_access_log
  for insert to authenticated
  with check (public.can_read_gallery(wedding_id));
