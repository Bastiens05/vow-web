-- Table déjà présente sur vow-mvp (migration document_shares du 6 décembre),
-- absente des fichiers du dépôt. Sans elle, 20261231120000 ne s'applique pas
-- sur une base locale vide. IF NOT EXISTS : aucun effet si la table existe déjà.
-- Retour arrière : drop table if exists public.document_shares;

create table if not exists public.document_shares (
  document_id uuid not null references public.documents (id) on delete cascade,
  vendor_user_id uuid not null references public.profiles (id) on delete cascade,
  shared_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now(),
  primary key (document_id, vendor_user_id)
);

alter table public.document_shares enable row level security;

grant select, insert, delete on public.document_shares to authenticated;

drop policy if exists document_shares_select on public.document_shares;
create policy document_shares_select on public.document_shares
  for select to authenticated
  using (
    vendor_user_id = (select auth.uid())
    or exists (
      select 1 from public.documents d
      where d.id = document_shares.document_id
        and public.is_wedding_couple(d.wedding_id)
    )
  );

drop policy if exists document_shares_insert on public.document_shares;
create policy document_shares_insert on public.document_shares
  for insert to authenticated
  with check (
    shared_by = (select auth.uid())
    and exists (
      select 1
      from public.documents d
      join public.wedding_members m on m.wedding_id = d.wedding_id
      where d.id = document_shares.document_id
        and public.is_wedding_couple(d.wedding_id)
        and m.user_id = document_shares.vendor_user_id
        and m.member_role = 'vendor'
    )
  );

drop policy if exists document_shares_delete on public.document_shares;
create policy document_shares_delete on public.document_shares
  for delete to authenticated
  using (
    exists (
      select 1 from public.documents d
      where d.id = document_shares.document_id
        and public.is_wedding_couple(d.wedding_id)
    )
  );
