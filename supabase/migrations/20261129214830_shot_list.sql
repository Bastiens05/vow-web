-- Replayable. Not applied yet.
-- Liste des prises : le couple, le photographe et le vidéaste de CE mariage.
-- Les autres métiers ne lisent pas ces lignes.
-- Les noms d'invités passent par shot_guest_names : nom seulement.

create table if not exists public.shot_items (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references public.weddings (id) on delete cascade,
  kind text not null,
  title text not null,
  people text not null default '',
  sort_order integer not null default 0,
  done_at timestamptz,
  created_at timestamptz not null default now(),
  constraint shot_items_kind check (kind in ('group', 'moment')),
  constraint shot_items_title check (char_length(btrim(title)) between 1 and 120),
  constraint shot_items_people check (char_length(people) <= 500),
  constraint shot_items_order check (sort_order between 0 and 500)
);

create index if not exists shot_items_wedding_idx
  on public.shot_items (wedding_id, sort_order);

alter table public.shot_items enable row level security;

revoke all on table public.shot_items from public, anon;
grant select, insert, update, delete on table public.shot_items to authenticated;

create or replace function public.can_edit_shots(wid uuid)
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
        and v.category::text in ('photographer', 'videographer')
    );
$$;

revoke all on function public.can_edit_shots(uuid) from public, anon;
grant execute on function public.can_edit_shots(uuid) to authenticated;

drop policy if exists shot_items_all on public.shot_items;
create policy shot_items_all on public.shot_items
  for all to authenticated
  using (public.can_edit_shots(wedding_id))
  with check (public.can_edit_shots(wedding_id));

create or replace function public.shot_guest_names(p_wedding uuid)
returns table (full_name text)
language sql
stable
security definer
set search_path = public
as $$
  select btrim(g.full_name)
  from public.guests g
  where g.wedding_id = p_wedding
    and public.can_edit_shots(p_wedding)
    and btrim(g.full_name) <> ''
  order by g.sort_order, g.full_name;
$$;

revoke all on function public.shot_guest_names(uuid) from public, anon;
grant execute on function public.shot_guest_names(uuid) to authenticated;
