-- Replayable. Not applied yet.
-- Préparatifs coiffure et maquillage.
-- Lecture : couple, coiffure, maquillage, coiffure-et-maquillage, photographe.
-- Écriture : couple, coiffure, maquillage, coiffure-et-maquillage.
-- Le photographe voit les horaires des préparatifs, il ne les change pas.

create table if not exists public.beauty_plans (
  wedding_id uuid primary key references public.weddings (id) on delete cascade,
  depart_at time not null
);

create table if not exists public.beauty_slots (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references public.weddings (id) on delete cascade,
  person text not null,
  service text not null,
  starts_at time,
  duration_min integer not null,
  stylist text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  constraint beauty_slots_person check (char_length(btrim(person)) between 1 and 80),
  constraint beauty_slots_service check (service in ('hair', 'makeup')),
  constraint beauty_slots_duration check (duration_min between 10 and 180),
  constraint beauty_slots_stylist check (char_length(stylist) <= 80),
  constraint beauty_slots_order check (sort_order between 0 and 200)
);

create index if not exists beauty_slots_wedding_idx
  on public.beauty_slots (wedding_id, service, sort_order);

alter table public.beauty_plans enable row level security;
alter table public.beauty_slots enable row level security;

revoke all on table public.beauty_plans from public, anon;
revoke all on table public.beauty_slots from public, anon;
grant select, insert, update, delete on table public.beauty_plans to authenticated;
grant select, insert, update, delete on table public.beauty_slots to authenticated;

create or replace function public.can_read_beauty(wid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_wedding_couple(wid)
    or exists (
      select 1
      from public.wedding_members m
      join public.vendor_profiles v on v.user_id = m.user_id
      where m.wedding_id = wid
        and m.user_id = auth.uid()
        and m.member_role = 'vendor'
        and v.category::text in ('hair', 'makeup', 'beauty', 'photographer')
    );
$$;

create or replace function public.can_edit_beauty(wid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_wedding_couple(wid)
    or exists (
      select 1
      from public.wedding_members m
      join public.vendor_profiles v on v.user_id = m.user_id
      where m.wedding_id = wid
        and m.user_id = auth.uid()
        and m.member_role = 'vendor'
        and v.category::text in ('hair', 'makeup', 'beauty')
    );
$$;

revoke all on function public.can_read_beauty(uuid) from public, anon;
revoke all on function public.can_edit_beauty(uuid) from public, anon;
grant execute on function public.can_read_beauty(uuid) to authenticated;
grant execute on function public.can_edit_beauty(uuid) to authenticated;

drop policy if exists beauty_plans_read on public.beauty_plans;
create policy beauty_plans_read on public.beauty_plans
  for select to authenticated
  using (public.can_read_beauty(wedding_id));

drop policy if exists beauty_plans_write on public.beauty_plans;
create policy beauty_plans_write on public.beauty_plans
  for all to authenticated
  using (public.can_edit_beauty(wedding_id))
  with check (public.can_edit_beauty(wedding_id));

drop policy if exists beauty_slots_read on public.beauty_slots;
create policy beauty_slots_read on public.beauty_slots
  for select to authenticated
  using (public.can_read_beauty(wedding_id));

drop policy if exists beauty_slots_write on public.beauty_slots;
create policy beauty_slots_write on public.beauty_slots
  for all to authenticated
  using (public.can_edit_beauty(wedding_id))
  with check (public.can_edit_beauty(wedding_id));
