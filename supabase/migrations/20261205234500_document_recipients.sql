-- Pas appliquée. Bastien la relit avant la production.
-- Un document du mariage n'est lisible que par les mariés, par celui qui l'a déposé,
-- et par les prestataires explicitement choisis dans document_shares.
-- Aucune ligne existante n'est modifiée ni supprimée. Aucun partage n'est créé.
-- Réversible : les policies remplacées peuvent être recréées comme avant.
-- Aucun fichier du stockage n'est déplacé ni effacé.

create or replace function public.can_read_document(doc uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.documents d
    where d.id = doc
      and (
        public.is_wedding_couple(d.wedding_id)
        or d.uploaded_by = (select auth.uid())
        or exists (
          select 1
          from public.document_shares s
          where s.document_id = d.id
            and s.vendor_user_id = (select auth.uid())
        )
      )
  );
$$;

revoke all on function public.can_read_document(uuid) from public, anon;
grant execute on function public.can_read_document(uuid) to authenticated;

create or replace function public.can_read_wedding_file(object_name text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_wedding_couple(public.storage_wedding_id(object_name))
    or (storage.foldername(object_name))[2] = (select auth.uid())::text
    or exists (
      select 1
      from public.documents d
      join public.document_shares s on s.document_id = d.id
      where d.storage_path = object_name
        and s.vendor_user_id = (select auth.uid())
    );
$$;

revoke all on function public.can_read_wedding_file(text) from public, anon;
grant execute on function public.can_read_wedding_file(text) to authenticated;

drop policy if exists documents_select on public.documents;
drop policy if exists documents_staff_select on public.documents;
create policy documents_select on public.documents
  for select to authenticated
  using (public.can_read_document(id));

drop policy if exists wedding_documents_select on storage.objects;
create policy wedding_documents_select on storage.objects
  for select to authenticated
  using (
    bucket_id = 'wedding-documents'
    and public.can_read_wedding_file(name)
  );

drop policy if exists wedding_documents_relocate_select on storage.objects;
create policy wedding_documents_relocate_select on storage.objects
  for select to authenticated
  using (
    bucket_id = 'wedding-documents'
    and public.storage_relocation_allows(bucket_id, name, 'select')
    and (
      public.is_wedding_couple(public.storage_wedding_id(name))
      or (storage.foldername(name))[2] = (select auth.uid())::text
      or public.can_read_wedding_file(name)
    )
  );
