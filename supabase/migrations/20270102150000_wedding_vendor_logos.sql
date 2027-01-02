-- Wedding members can read vendor logo paths even when the showcase is unpublished.
create or replace function public.wedding_vendor_logos(p_wedding_id uuid)
returns table (
  user_id uuid,
  logo_path text
)
language sql
stable
security definer
set search_path = public
as $$
  select
    v.user_id,
    v.logo_path
  from public.wedding_members m
  join public.vendor_profiles v on v.user_id = m.user_id and m.member_role = 'vendor'
  where m.wedding_id = p_wedding_id
    and (public.is_wedding_member(p_wedding_id) or public.is_wedding_staff(p_wedding_id));
$$;

revoke all on function public.wedding_vendor_logos(uuid) from public, anon;
grant execute on function public.wedding_vendor_logos(uuid) to authenticated;
