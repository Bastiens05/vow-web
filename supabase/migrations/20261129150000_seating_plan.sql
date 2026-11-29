-- Replayable. Not applied yet.
-- Plan de table : forme ronde ou rectangulaire.
-- Lecture : le couple, le traiteur, le lieu et le wedding planner de CE mariage.
-- Écriture : le couple seulement.
-- Les régimes restent dans guest_diets. Le lieu et le planner ne les lisent pas.

alter table public.seating_tables
  add column if not exists shape text not null default 'round';

alter table public.seating_tables
  drop constraint if exists seating_tables_shape;

alter table public.seating_tables
  add constraint seating_tables_shape
  check (shape in ('round', 'rect'));

create index if not exists seating_tables_wedding_idx
  on public.seating_tables (wedding_id, sort_order);

create index if not exists seating_assignments_table_idx
  on public.seating_assignments (table_id);

create or replace function public.can_read_seating(wid uuid)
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
        and v.category::text in ('caterer', 'venue', 'planner')
    );
$$;

revoke all on function public.can_read_seating(uuid) from public, anon;
grant execute on function public.can_read_seating(uuid) to authenticated;

drop policy if exists seating_tables_read on public.seating_tables;
create policy seating_tables_read on public.seating_tables
  for select to authenticated
  using (public.can_read_seating(wedding_id));

drop policy if exists seating_tables_couple on public.seating_tables;
create policy seating_tables_couple on public.seating_tables
  for all to authenticated
  using (public.is_wedding_couple(wedding_id))
  with check (public.is_wedding_couple(wedding_id));

drop policy if exists seating_assignments_read on public.seating_assignments;
create policy seating_assignments_read on public.seating_assignments
  for select to authenticated
  using (
    exists (
      select 1
      from public.seating_tables t
      where t.id = table_id
        and public.can_read_seating(t.wedding_id)
    )
  );

drop policy if exists seating_assignments_couple on public.seating_assignments;
create policy seating_assignments_couple on public.seating_assignments
  for all to authenticated
  using (
    exists (
      select 1
      from public.seating_tables t
      where t.id = table_id
        and public.is_wedding_couple(t.wedding_id)
    )
  )
  with check (
    exists (
      select 1
      from public.seating_tables t
      join public.guests g on g.wedding_id = t.wedding_id and g.id = guest_id
      where t.id = table_id
        and public.is_wedding_couple(t.wedding_id)
    )
  );
