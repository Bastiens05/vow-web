-- Galerie privée : le couple et le photographe seulement. Idempotente. Non appliquée.

create or replace function public.can_manage_gallery(wid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.vendor_profiles v
    join public.wedding_members m
      on m.user_id = v.user_id
     and m.wedding_id = wid
     and m.member_role = 'vendor'
    where v.user_id = auth.uid()
      and v.category = 'photographer'
  );
$$;

create or replace function public.can_read_gallery(wid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_wedding_couple(wid) or public.can_manage_gallery(wid);
$$;

revoke all on function public.can_manage_gallery(uuid) from public, anon;
revoke all on function public.can_read_gallery(uuid) from public, anon;
grant execute on function public.can_manage_gallery(uuid) to authenticated;
grant execute on function public.can_read_gallery(uuid) to authenticated;

drop policy if exists gallery_locks_write on public.gallery_locks;
create policy gallery_locks_write on public.gallery_locks
  for all to authenticated
  using (public.is_wedding_couple(wedding_id) or public.can_manage_gallery(wedding_id))
  with check (public.is_wedding_couple(wedding_id) or public.can_manage_gallery(wedding_id));

drop policy if exists gallery_locks_member on public.gallery_locks;
create policy gallery_locks_member on public.gallery_locks
  for select to authenticated
  using (public.can_read_gallery(wedding_id));

drop policy if exists gallery_settings_photo_write on public.gallery_settings;
create policy gallery_settings_photo_write on public.gallery_settings
  for update to authenticated
  using (public.can_manage_gallery(wedding_id))
  with check (public.can_manage_gallery(wedding_id));

drop policy if exists gallery_settings_member on public.gallery_settings;
create policy gallery_settings_member on public.gallery_settings
  for select to authenticated
  using (public.can_read_gallery(wedding_id));
