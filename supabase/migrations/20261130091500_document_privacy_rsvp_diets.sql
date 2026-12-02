-- À RELIRE. Ne pas appliquer avant l'accord de Bastien.
-- Documents du mariage : chacun voit les siens et ceux que le couple lui partage.
-- Le couple voit tout. On ne supprime que ses propres fichiers (le couple aussi, puisqu'il les gère).
-- La ligne n'est retirée qu'une fois l'objet Storage déjà supprimé par l'API Storage.
-- Pas de delete from storage.objects : le trigger protect_objects_delete l'interdit.
-- RSVP : le régime libre est écrit dans guest_diets, et le même invité est mis à jour.

create table if not exists public.document_shares (
  document_id uuid not null references public.documents (id) on delete cascade,
  vendor_user_id uuid not null references public.profiles (id) on delete cascade,
  shared_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now(),
  primary key (document_id, vendor_user_id)
);

alter table public.document_shares enable row level security;

revoke all on table public.document_shares from public, anon;
grant select, insert, delete on table public.document_shares to authenticated;
revoke truncate, references, trigger on public.document_shares from authenticated, anon;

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
        or d.uploaded_by = auth.uid()
        or exists (
          select 1
          from public.document_shares s
          where s.document_id = d.id
            and s.vendor_user_id = auth.uid()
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
    or (storage.foldername(object_name))[2] = auth.uid()::text
    or exists (
      select 1
      from public.documents d
      join public.document_shares s on s.document_id = d.id
      where d.storage_path = object_name
        and s.vendor_user_id = auth.uid()
    );
$$;

revoke all on function public.can_read_wedding_file(text) from public, anon;
grant execute on function public.can_read_wedding_file(text) to authenticated;

drop policy if exists document_shares_select on public.document_shares;
create policy document_shares_select on public.document_shares
  for select to authenticated
  using (
    vendor_user_id = auth.uid()
    or exists (
      select 1 from public.documents d
      where d.id = document_id and public.is_wedding_couple(d.wedding_id)
    )
  );

drop policy if exists document_shares_insert on public.document_shares;
create policy document_shares_insert on public.document_shares
  for insert to authenticated
  with check (
    shared_by = auth.uid()
    and exists (
      select 1
      from public.documents d
      join public.wedding_members m on m.wedding_id = d.wedding_id
      where d.id = document_id
        and public.is_wedding_couple(d.wedding_id)
        and m.user_id = vendor_user_id
        and m.member_role = 'vendor'
    )
  );

drop policy if exists document_shares_delete on public.document_shares;
create policy document_shares_delete on public.document_shares
  for delete to authenticated
  using (
    exists (
      select 1 from public.documents d
      where d.id = document_id and public.is_wedding_couple(d.wedding_id)
    )
  );

drop policy if exists documents_select on public.documents;
drop policy if exists documents_staff_select on public.documents;
create policy documents_select on public.documents
  for select to authenticated
  using (public.can_read_document(id));

drop policy if exists documents_delete on public.documents;
create policy documents_delete on public.documents
  for delete to authenticated
  using (
    uploaded_by = auth.uid()
    or public.is_wedding_couple(wedding_id)
  );

drop policy if exists wedding_documents_select on storage.objects;
create policy wedding_documents_select on storage.objects
  for select to authenticated
  using (
    bucket_id = 'wedding-documents'
    and public.can_read_wedding_file(name)
  );

drop policy if exists wedding_documents_delete on storage.objects;
create policy wedding_documents_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'wedding-documents'
    and public.is_wedding_member(public.storage_wedding_id(name))
    and (
      public.is_wedding_couple(public.storage_wedding_id(name))
      or (storage.foldername(name))[2] = auth.uid()::text
    )
  );

create or replace function public.documents_need_storage_gone()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if exists (
    select 1
    from storage.objects
    where bucket_id = 'wedding-documents'
      and name = old.storage_path
  ) then
    raise exception 'Retirez le fichier avant la ligne';
  end if;
  return old;
end;
$$;

revoke all on function public.documents_need_storage_gone() from public, anon;
grant execute on function public.documents_need_storage_gone() to authenticated;

drop trigger if exists documents_need_storage_gone_row on public.documents;
create trigger documents_need_storage_gone_row
  before delete on public.documents
  for each row execute function public.documents_need_storage_gone();

-- Les documents déjà déposés par le couple restent lisibles par les prestataires
-- déjà membres (les devis du mariage démo 70a98cad, entre autres).
-- Un document créé ensuite n'est partagé que si le couple le fait.
insert into public.document_shares (document_id, vendor_user_id, shared_by)
select d.id, vendor.user_id, d.uploaded_by
from public.documents d
join public.wedding_members uploader
  on uploader.wedding_id = d.wedding_id
 and uploader.user_id = d.uploaded_by
 and uploader.member_role = 'couple'
join public.wedding_members vendor
  on vendor.wedding_id = d.wedding_id
 and vendor.member_role = 'vendor'
on conflict (document_id, vendor_user_id) do nothing;

create or replace function public.submit_rsvp(
  p_token text,
  p_name text,
  p_attending boolean,
  p_diet text
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  page public.rsvp_pages%rowtype;
  answers integer;
  clean_name text := btrim(coalesce(p_name, ''));
  clean_diet text := left(btrim(coalesce(p_diet, '')), 200);
  lowered text := lower(clean_diet);
  diet_code text := 'none';
  allergen_codes text[] := '{}';
  v_guest_id uuid;
  coming boolean := coalesce(p_attending, false);
begin
  if char_length(clean_name) < 2 then
    raise exception 'Indiquez votre nom';
  end if;
  select * into page from public.rsvp_pages where token = p_token and enabled;
  if not found then
    raise exception 'Ce lien ne répond plus';
  end if;

  if lowered ~ 'v[ée]g[ée]tarien' or lowered ~ 'vegetarian' then
    diet_code := 'vegetarian';
  elsif lowered ~ 'v[ée]gan' or lowered = 'vegan' then
    diet_code := 'vegan';
  elsif lowered ~ 'halal' then
    diet_code := 'halal';
  elsif lowered ~ 'casher' or lowered ~ 'kosher' then
    diet_code := 'kosher';
  elsif lowered ~ 'sans porc' or lowered ~ 'no pork' then
    diet_code := 'no_pork';
  elsif lowered ~ 'enfant' or lowered = 'child' then
    diet_code := 'child';
  end if;
  if lowered ~ 'gluten' then
    allergen_codes := array['gluten'];
  end if;

  if exists (
    select 1 from public.rsvp_answers a
    where a.wedding_id = page.wedding_id and lower(btrim(a.full_name)) = lower(clean_name)
  ) then
    update public.rsvp_answers
      set attending = coming, diet = clean_diet
      where wedding_id = page.wedding_id and lower(btrim(full_name)) = lower(clean_name);
  else
    select count(*) into answers from public.rsvp_answers where wedding_id = page.wedding_id;
    if answers >= 400 then
      raise exception 'La liste est complète';
    end if;
    insert into public.rsvp_answers (wedding_id, full_name, attending, diet)
    values (page.wedding_id, clean_name, coming, clean_diet);
  end if;

  if coming then
    select g.id into v_guest_id
    from public.guests g
    where g.wedding_id = page.wedding_id and lower(btrim(g.full_name)) = lower(clean_name)
    limit 1;
    if v_guest_id is null then
      insert into public.guests (wedding_id, full_name, dietary)
      values (page.wedding_id, clean_name, clean_diet)
      returning id into v_guest_id;
    else
      update public.guests set dietary = clean_diet where id = v_guest_id;
    end if;
    update public.guest_diets
      set diet = diet_code,
          allergens = allergen_codes,
          updated_at = now()
      where guest_id = v_guest_id;
    if not found then
      insert into public.guest_diets (guest_id, wedding_id, full_name, diet, allergens)
      values (v_guest_id, page.wedding_id, clean_name, diet_code, allergen_codes);
    end if;
  end if;
  return true;
end;
$$;

revoke all on function public.submit_rsvp(text, text, boolean, text) from public;
grant execute on function public.submit_rsvp(text, text, boolean, text) to anon, authenticated;
