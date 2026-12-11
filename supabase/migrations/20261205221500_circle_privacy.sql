-- Not applied. Bastien reviews this before it touches production.
-- Health data: caterers no longer read guest names. Totals require couple consent.
-- Removing a vendor drops membership only. Private messages stay.
-- A vendor can confirm the facts they were shown. The couple reads that status.

create or replace function public.can_read_guest_diets(wid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_wedding_couple(wid);
$$;

create or replace function public.diet_shared_totals(p_wedding uuid)
returns table (kind text, label text, total integer)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  allowed boolean;
begin
  if auth.uid() is null then
    return;
  end if;
  select
    public.is_wedding_couple(p_wedding)
    or exists (
      select 1
      from public.wedding_members m
      join public.vendor_profiles v on v.user_id = m.user_id
      where m.wedding_id = p_wedding
        and m.user_id = auth.uid()
        and m.member_role = 'vendor'
        and v.category::text in ('caterer', 'cake')
    )
  into allowed;
  if not coalesce(allowed, false) then
    return;
  end if;
  if not exists (
    select 1 from public.wedding_profile wp
    where wp.wedding_id = p_wedding
      and wp.facts ->> 'diet_share' = 'oui'
  ) then
    return;
  end if;
  return query
  select 'diet'::text, d.diet, count(*)::integer
  from public.guest_diets d
  where d.wedding_id = p_wedding
    and d.diet <> 'none'
  group by d.diet
  union all
  select 'allergen'::text, allergen, count(*)::integer
  from public.guest_diets d
  cross join lateral unnest(d.allergens) as allergen
  where d.wedding_id = p_wedding
  group by allergen;
end;
$$;

revoke all on function public.diet_shared_totals(uuid) from public, anon;
grant execute on function public.diet_shared_totals(uuid) to authenticated;

create or replace function public.remove_circle_vendor(p_wedding uuid, p_vendor uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_wedding_couple(p_wedding) then
    raise exception 'Réservé aux mariés';
  end if;
  if not exists (
    select 1 from public.wedding_members m
    where m.wedding_id = p_wedding
      and m.user_id = p_vendor
      and m.member_role = 'vendor'
  ) then
    raise exception 'Prestataire introuvable';
  end if;
  delete from public.wedding_members
  where wedding_id = p_wedding
    and user_id = p_vendor
    and member_role = 'vendor';
end;
$$;

revoke all on function public.remove_circle_vendor(uuid, uuid) from public, anon;
grant execute on function public.remove_circle_vendor(uuid, uuid) to authenticated;

create table if not exists public.circle_confirmations (
  wedding_id uuid not null references public.weddings (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  confirmed_at timestamptz not null default now(),
  primary key (wedding_id, user_id)
);

alter table public.circle_confirmations enable row level security;
revoke all on table public.circle_confirmations from public, anon;
grant select on table public.circle_confirmations to authenticated;

create or replace function public.confirm_circle_facts(p_wedding uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_wedding_vendor(p_wedding) and not public.is_wedding_staff(p_wedding) then
    raise exception 'Réservé au prestataire';
  end if;
  insert into public.circle_confirmations (wedding_id, user_id, confirmed_at)
  values (p_wedding, auth.uid(), now())
  on conflict (wedding_id, user_id) do update set confirmed_at = now();
end;
$$;

revoke all on function public.confirm_circle_facts(uuid) from public, anon;
grant execute on function public.confirm_circle_facts(uuid) to authenticated;

create or replace function public.circle_status(p_wedding uuid)
returns table (user_id uuid, confirmed_at timestamptz)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if public.is_wedding_couple(p_wedding) then
    return query
    select c.user_id, c.confirmed_at
    from public.circle_confirmations c
    where c.wedding_id = p_wedding;
    return;
  end if;
  if public.is_wedding_vendor(p_wedding) or public.is_wedding_staff(p_wedding) then
    return query
    select c.user_id, c.confirmed_at
    from public.circle_confirmations c
    where c.wedding_id = p_wedding
      and c.user_id = auth.uid();
  end if;
end;
$$;

revoke all on function public.circle_status(uuid) from public, anon;
grant execute on function public.circle_status(uuid) to authenticated;

-- Simple contacts live in wedding_profile.facts.circle_contacts.
-- Every stored trade may read that one key. Names of guests stay out of it.
insert into public.profile_field_access (field_key, category)
select 'circle_contacts', category
from unnest(array[
  'photographer', 'videographer', 'dj', 'florist', 'caterer', 'venue', 'planner',
  'beauty', 'officiant', 'other', 'cake', 'wine', 'animation', 'decor', 'hair',
  'makeup', 'attire', 'stationery', 'transport'
]) as category
on conflict do nothing;

-- Contracts were readable by every member of the wedding.
-- After this file, a vendor reads only the requests they sent; the couple reads all.
drop policy if exists signature_requests_select on public.signature_requests;
create policy signature_requests_select on public.signature_requests
  for select to authenticated
  using (public.is_wedding_couple(wedding_id) or requested_by = auth.uid());
