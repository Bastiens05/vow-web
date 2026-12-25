-- Replayable. Not applied yet.
-- Bulle de documents d'un prestataire, partagée avec le couple seulement.
-- Pas de delete from storage.objects : le trigger protect_objects_delete l'interdit.
-- Le retrait passe par l'API Storage, que la policy delete autorise.

insert into storage.buckets (id, name, public)
values ('vendor-bubbles', 'vendor-bubbles', false)
on conflict (id) do nothing;

create or replace function public.can_read_bubble(wid uuid, vendor uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_wedding_couple(wid)
    or (
      vendor = auth.uid()
      and public.is_wedding_vendor(wid)
    );
$$;

revoke all on function public.can_read_bubble(uuid, uuid) from public, anon;
grant execute on function public.can_read_bubble(uuid, uuid) to authenticated;

create table if not exists public.bubble_documents (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references public.weddings (id) on delete cascade,
  vendor_user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null,
  title text not null,
  file_name text not null,
  storage_path text not null,
  amount_cents integer,
  status text not null default 'to_sign',
  created_at timestamptz not null default now(),
  constraint bubble_documents_kind check (kind in ('quote', 'contract', 'invoice', 'image', 'other')),
  constraint bubble_documents_title check (char_length(btrim(title)) between 1 and 120),
  constraint bubble_documents_file check (char_length(file_name) between 1 and 180),
  constraint bubble_documents_path check (char_length(storage_path) between 1 and 400),
  constraint bubble_documents_amount check (amount_cents is null or (amount_cents >= 0 and amount_cents <= 100000000)),
  constraint bubble_documents_status check (status in ('to_sign', 'signed', 'paid'))
);

create index if not exists bubble_documents_wedding_idx
  on public.bubble_documents (wedding_id, vendor_user_id, created_at desc);

alter table public.bubble_documents enable row level security;

revoke all on table public.bubble_documents from public, anon;
grant select, insert, update, delete on table public.bubble_documents to authenticated;

drop policy if exists bubble_documents_all on public.bubble_documents;
create policy bubble_documents_all on public.bubble_documents
  for all to authenticated
  using (public.can_read_bubble(wedding_id, vendor_user_id))
  with check (public.can_read_bubble(wedding_id, vendor_user_id));

drop policy if exists vendor_bubbles_select on storage.objects;
create policy vendor_bubbles_select on storage.objects
  for select to authenticated
  using (
    bucket_id = 'vendor-bubbles'
    and public.can_read_bubble(
      public.storage_wedding_id(name),
      nullif((storage.foldername(name))[2], '')::uuid
    )
  );

drop policy if exists vendor_bubbles_insert on storage.objects;
create policy vendor_bubbles_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'vendor-bubbles'
    and public.can_read_bubble(
      public.storage_wedding_id(name),
      nullif((storage.foldername(name))[2], '')::uuid
    )
  );

drop policy if exists vendor_bubbles_delete on storage.objects;
create policy vendor_bubbles_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'vendor-bubbles'
    and public.can_read_bubble(
      public.storage_wedding_id(name),
      nullif((storage.foldername(name))[2], '')::uuid
    )
  );
