-- Replayable. Not applied yet.
-- Familles composées par le couple, côté marié ou mariée.
-- Le photographe et le vidéaste les lisent pour proposer les groupes.
-- Eux n'écrivent pas ces regroupements.

create table if not exists public.guest_families (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references public.weddings (id) on delete cascade,
  label text not null,
  side text not null,
  created_at timestamptz not null default now(),
  constraint guest_families_label check (char_length(btrim(label)) between 1 and 80),
  constraint guest_families_side check (side in ('one', 'two'))
);

create table if not exists public.guest_family_members (
  guest_id uuid primary key references public.guests (id) on delete cascade,
  family_id uuid not null references public.guest_families (id) on delete cascade,
  wedding_id uuid not null references public.weddings (id) on delete cascade
);

create index if not exists guest_families_wedding_idx on public.guest_families (wedding_id);
create index if not exists guest_family_members_family_idx on public.guest_family_members (family_id);

alter table public.guest_families enable row level security;
alter table public.guest_family_members enable row level security;

revoke all on table public.guest_families from public, anon;
revoke all on table public.guest_family_members from public, anon;
grant select, insert, update, delete on table public.guest_families to authenticated;
grant select, insert, update, delete on table public.guest_family_members to authenticated;

drop policy if exists guest_families_read on public.guest_families;
create policy guest_families_read on public.guest_families
  for select to authenticated
  using (public.can_edit_shots(wedding_id));

drop policy if exists guest_families_write on public.guest_families;
create policy guest_families_write on public.guest_families
  for all to authenticated
  using (public.is_wedding_couple(wedding_id))
  with check (public.is_wedding_couple(wedding_id));

create or replace function public.guest_family_members_bind()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  wid uuid;
  guest_wedding uuid;
begin
  select wedding_id into wid from public.guest_families where id = new.family_id;
  select wedding_id into guest_wedding from public.guests where id = new.guest_id;
  if wid is null or guest_wedding is null or wid is distinct from guest_wedding then
    raise exception 'Cette famille ne correspond pas à l''invité';
  end if;
  new.wedding_id := wid;
  return new;
end;
$$;

revoke all on function public.guest_family_members_bind() from public, anon;
grant execute on function public.guest_family_members_bind() to authenticated;

drop trigger if exists guest_family_members_bind_row on public.guest_family_members;
create trigger guest_family_members_bind_row
  before insert or update on public.guest_family_members
  for each row execute function public.guest_family_members_bind();

drop policy if exists guest_family_members_read on public.guest_family_members;
create policy guest_family_members_read on public.guest_family_members
  for select to authenticated
  using (public.can_edit_shots(wedding_id));

drop policy if exists guest_family_members_write on public.guest_family_members;
create policy guest_family_members_write on public.guest_family_members
  for all to authenticated
  using (public.is_wedding_couple(wedding_id))
  with check (public.is_wedding_couple(wedding_id));
