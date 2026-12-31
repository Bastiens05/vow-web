-- Galerie couple, accord prestataires, sélections, preuves, infos partagées, exports RGPD.
-- Idempotente. Non appliquée sur la base partagée preview/production.

create table if not exists public.gallery_settings (
  wedding_id uuid primary key references public.weddings (id) on delete cascade,
  vendor_share_consent boolean not null default false,
  vendor_share_consent_at timestamptz,
  vendor_share_consent_by uuid references public.profiles (id),
  faces_enabled boolean not null default false,
  guest_moments jsonb not null default '{"Préparatifs":false,"Cérémonie":true,"Couple":true,"Cocktail":true,"Soirée":true}'::jsonb,
  guest_download_hd boolean not null default false,
  guest_password_hash text,
  guest_expires_at timestamptz,
  guest_token text,
  prep_private_default boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.gallery_locks (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references public.weddings (id) on delete cascade,
  file_id uuid references public.delivery_files (id) on delete cascade,
  moment text,
  locked_by uuid not null references public.profiles (id),
  locked_by_role text not null check (locked_by_role in ('couple', 'photographer')),
  photographer_name text,
  created_at timestamptz not null default now(),
  constraint gallery_locks_target check (file_id is not null or moment is not null)
);

create table if not exists public.gallery_selections (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references public.weddings (id) on delete cascade,
  product_key text not null,
  product_label text not null,
  quota_min integer not null default 0,
  quota_max integer not null default 0,
  extra_price_cents integer not null default 0,
  due_on date,
  message text not null default '',
  created_at timestamptz not null default now(),
  unique (wedding_id, product_key)
);

create table if not exists public.gallery_selection_items (
  selection_id uuid not null references public.gallery_selections (id) on delete cascade,
  file_id uuid not null references public.delivery_files (id) on delete cascade,
  comment text not null default '',
  added_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  primary key (selection_id, file_id)
);

create table if not exists public.gallery_proofs (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references public.weddings (id) on delete cascade,
  kind text not null check (kind in ('selection', 'bat', 'vendor_share', 'guest_link')),
  product_key text,
  actor_id uuid not null references public.profiles (id),
  actor_name text not null default '',
  payload jsonb not null default '{}'::jsonb,
  recorded_at timestamptz not null default now()
);

create table if not exists public.wedding_shared_facts (
  wedding_id uuid primary key references public.weddings (id) on delete cascade,
  facts jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id)
);

create table if not exists public.privacy_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('export', 'delete')),
  status text not null default 'recorded',
  created_at timestamptz not null default now()
);

alter table public.gallery_settings enable row level security;
alter table public.gallery_locks enable row level security;
alter table public.gallery_selections enable row level security;
alter table public.gallery_selection_items enable row level security;
alter table public.gallery_proofs enable row level security;
alter table public.wedding_shared_facts enable row level security;
alter table public.privacy_requests enable row level security;

grant select, insert, update, delete on public.gallery_settings to authenticated;
grant select, insert, update, delete on public.gallery_locks to authenticated;
grant select, insert, update, delete on public.gallery_selections to authenticated;
grant select, insert, update, delete on public.gallery_selection_items to authenticated;
grant select, insert on public.gallery_proofs to authenticated;
grant select, insert, update on public.wedding_shared_facts to authenticated;
grant select, insert on public.privacy_requests to authenticated;

drop policy if exists gallery_settings_member on public.gallery_settings;
create policy gallery_settings_member on public.gallery_settings
  for select to authenticated
  using (public.is_wedding_member(wedding_id) or public.is_wedding_couple(wedding_id));

drop policy if exists gallery_settings_couple_write on public.gallery_settings;
create policy gallery_settings_couple_write on public.gallery_settings
  for all to authenticated
  using (public.is_wedding_couple(wedding_id))
  with check (public.is_wedding_couple(wedding_id));

drop policy if exists gallery_settings_photo_write on public.gallery_settings;
create policy gallery_settings_photo_write on public.gallery_settings
  for update to authenticated
  using (public.is_wedding_vendor(wedding_id))
  with check (public.is_wedding_vendor(wedding_id));

drop policy if exists gallery_locks_member on public.gallery_locks;
create policy gallery_locks_member on public.gallery_locks
  for select to authenticated
  using (public.is_wedding_member(wedding_id) or public.is_wedding_couple(wedding_id));

drop policy if exists gallery_locks_write on public.gallery_locks;
create policy gallery_locks_write on public.gallery_locks
  for all to authenticated
  using (public.is_wedding_couple(wedding_id) or public.is_wedding_vendor(wedding_id))
  with check (public.is_wedding_couple(wedding_id) or public.is_wedding_vendor(wedding_id));

drop policy if exists gallery_selections_member on public.gallery_selections;
create policy gallery_selections_member on public.gallery_selections
  for select to authenticated
  using (public.is_wedding_member(wedding_id) or public.is_wedding_couple(wedding_id));

drop policy if exists gallery_selections_vendor on public.gallery_selections;
create policy gallery_selections_vendor on public.gallery_selections
  for all to authenticated
  using (public.is_wedding_vendor(wedding_id))
  with check (public.is_wedding_vendor(wedding_id));

drop policy if exists gallery_selection_items_read on public.gallery_selection_items;
create policy gallery_selection_items_read on public.gallery_selection_items
  for select to authenticated
  using (
    exists (
      select 1 from public.gallery_selections s
      where s.id = selection_id
        and (public.is_wedding_couple(s.wedding_id) or public.is_wedding_vendor(s.wedding_id))
    )
  );

drop policy if exists gallery_selection_items_couple on public.gallery_selection_items;
create policy gallery_selection_items_couple on public.gallery_selection_items
  for all to authenticated
  using (
    exists (
      select 1 from public.gallery_selections s
      where s.id = selection_id and public.is_wedding_couple(s.wedding_id)
    )
  )
  with check (
    exists (
      select 1 from public.gallery_selections s
      where s.id = selection_id and public.is_wedding_couple(s.wedding_id)
    )
  );

drop policy if exists gallery_proofs_read on public.gallery_proofs;
create policy gallery_proofs_read on public.gallery_proofs
  for select to authenticated
  using (public.is_wedding_couple(wedding_id) or public.is_wedding_vendor(wedding_id));

drop policy if exists gallery_proofs_insert on public.gallery_proofs;
create policy gallery_proofs_insert on public.gallery_proofs
  for insert to authenticated
  with check (
    actor_id = auth.uid()
    and (public.is_wedding_couple(wedding_id) or public.is_wedding_vendor(wedding_id))
  );

drop policy if exists wedding_shared_facts_member on public.wedding_shared_facts;
create policy wedding_shared_facts_member on public.wedding_shared_facts
  for select to authenticated
  using (public.is_wedding_member(wedding_id) or public.is_wedding_couple(wedding_id));

drop policy if exists wedding_shared_facts_write on public.wedding_shared_facts;
create policy wedding_shared_facts_write on public.wedding_shared_facts
  for all to authenticated
  using (public.is_wedding_couple(wedding_id) or public.is_wedding_vendor(wedding_id))
  with check (public.is_wedding_couple(wedding_id) or public.is_wedding_vendor(wedding_id));

drop policy if exists privacy_requests_own on public.privacy_requests;
create policy privacy_requests_own on public.privacy_requests
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- Le couple peut lire le nom commercial d'un prestataire de son mariage même si la vitrine n'est pas publiée.
create or replace function public.wedding_vendor_cards(p_wedding uuid)
returns table (id uuid, user_id uuid, business_name text, published boolean)
language sql
stable
security definer
set search_path = public
as $$
  select v.id, v.user_id, v.business_name, v.published
  from public.vendor_profiles v
  join public.wedding_members m on m.user_id = v.user_id and m.wedding_id = p_wedding and m.member_role = 'vendor'
  where public.is_wedding_couple(p_wedding) or public.is_wedding_member(p_wedding);
$$;

revoke all on function public.wedding_vendor_cards(uuid) from public, anon;
grant execute on function public.wedding_vendor_cards(uuid) to authenticated;
