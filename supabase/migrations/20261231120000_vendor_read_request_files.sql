-- Le prestataire du mariage doit pouvoir lire le fichier déposé par le couple
-- pour une demande de document. Le dossier coffre reste réservé à son propriétaire.

create or replace function public.can_read_wedding_file(object_name text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_wedding_couple(public.storage_wedding_id(object_name))
    or (storage.foldername(object_name))[2] = (select auth.uid())::text
    or (
      public.is_wedding_vendor(public.storage_wedding_id(object_name))
      and coalesce((storage.foldername(object_name))[1], '') <> 'coffre'
    )
    or exists (
      select 1
      from public.documents d
      join public.document_shares s on s.document_id = d.id
      where d.storage_path = object_name
        and s.vendor_user_id = (select auth.uid())
    );
$$;
