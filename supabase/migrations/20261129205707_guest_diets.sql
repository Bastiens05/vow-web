-- Applied.
-- Régimes et allergènes des invités.
-- Le couple écrit. Le traiteur et le pâtissier de CE mariage lisent.
-- Un DJ, un photographe, le lieu ou le planner ne lisent pas ces lignes.
-- Aucune colonne de contact : pas de courriel, pas de téléphone.

create or replace function public.guest_allergen_codes_ok(codes text[])
returns boolean
language sql
immutable
set search_path = public
as $$
  select coalesce(codes, '{}') <@ array[
    'gluten', 'crustaceans', 'eggs', 'fish', 'peanuts', 'soy', 'milk', 'nuts',
    'celery', 'mustard', 'sesame', 'sulphites', 'lupin', 'molluscs'
  ]::text[];
$$;

revoke all on function public.guest_allergen_codes_ok(text[]) from public, anon;
grant execute on function public.guest_allergen_codes_ok(text[]) to authenticated;

create or replace function public.can_read_guest_diets(wid uuid)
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
        and v.category::text in ('caterer', 'cake')
    );
$$;

revoke all on function public.can_read_guest_diets(uuid) from public, anon;
grant execute on function public.can_read_guest_diets(uuid) to authenticated;

create table if not exists public.guest_diets (
  guest_id uuid primary key references public.guests (id) on delete cascade,
  wedding_id uuid not null references public.weddings (id) on delete cascade,
  full_name text not null,
  diet text not null default 'none',
  allergens text[] not null default '{}',
  note text not null default '',
  updated_at timestamptz not null default now(),
  constraint guest_diets_name check (char_length(btrim(full_name)) between 1 and 120),
  constraint guest_diets_diet check (
    diet in ('none', 'vegetarian', 'vegan', 'no_pork', 'halal', 'kosher', 'child')
  ),
  constraint guest_diets_allergens check (public.guest_allergen_codes_ok(allergens)),
  constraint guest_diets_note check (
    char_length(note) <= 400
    and note !~* '@'
    and note !~ '(?:(?:\+|00)33[\s.-]?|0)[1-9](?:[\s.-]?\d{2}){4}'
  )
);

create index if not exists guest_diets_wedding_idx on public.guest_diets (wedding_id, full_name);

alter table public.guest_diets enable row level security;

revoke all on table public.guest_diets from public, anon;
grant select, insert, update, delete on table public.guest_diets to authenticated;

drop policy if exists guest_diets_select on public.guest_diets;
create policy guest_diets_select on public.guest_diets
  for select to authenticated
  using (public.can_read_guest_diets(wedding_id));

drop policy if exists guest_diets_insert on public.guest_diets;
create policy guest_diets_insert on public.guest_diets
  for insert to authenticated
  with check (public.is_wedding_couple(wedding_id));

drop policy if exists guest_diets_update on public.guest_diets;
create policy guest_diets_update on public.guest_diets
  for update to authenticated
  using (public.is_wedding_couple(wedding_id))
  with check (public.is_wedding_couple(wedding_id));

drop policy if exists guest_diets_delete on public.guest_diets;
create policy guest_diets_delete on public.guest_diets
  for delete to authenticated
  using (public.is_wedding_couple(wedding_id));

-- Le nom affiché est recopié depuis l'invité. Le client ne peut pas y glisser un contact.
-- security definer : le traiteur peut créer un invité, et cette ligne doit naître
-- même s'il n'a pas le droit d'écrire dans guest_diets.
create or replace function public.guest_diets_lock()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  guest_name text;
  guest_wedding uuid;
begin
  if tg_op = 'UPDATE' and new.guest_id is distinct from old.guest_id then
    raise exception 'Cet invité ne peut pas changer';
  end if;

  select btrim(full_name), wedding_id
    into guest_name, guest_wedding
  from public.guests
  where id = new.guest_id;

  if guest_wedding is null or guest_name is null or char_length(guest_name) < 1 then
    raise exception 'Invité introuvable';
  end if;

  new.wedding_id := guest_wedding;
  new.full_name := guest_name;
  new.diet := lower(btrim(coalesce(new.diet, 'none')));
  new.note := btrim(coalesce(new.note, ''));
  new.allergens := (
    select coalesce(array_agg(distinct code), '{}')
    from unnest(coalesce(new.allergens, '{}'::text[])) as code
  );
  new.updated_at := now();
  return new;
end;
$$;

create or replace function public.guests_sync_diet()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.guest_diets (guest_id, wedding_id, full_name)
  values (new.id, new.wedding_id, btrim(new.full_name))
  on conflict (guest_id) do update
    set full_name = excluded.full_name,
        wedding_id = excluded.wedding_id,
        updated_at = now();
  return new;
end;
$$;

revoke all on function public.guest_diets_lock() from public, anon;
revoke all on function public.guests_sync_diet() from public, anon;
grant execute on function public.guest_diets_lock() to authenticated;
grant execute on function public.guests_sync_diet() to authenticated;

drop trigger if exists guest_diets_lock_row on public.guest_diets;
create trigger guest_diets_lock_row
  before insert or update on public.guest_diets
  for each row execute function public.guest_diets_lock();

drop trigger if exists guests_sync_diet_row on public.guests;
create trigger guests_sync_diet_row
  after insert or update of full_name, wedding_id on public.guests
  for each row execute function public.guests_sync_diet();

-- Reprend les invités déjà saisis. Aucune ligne fictive.
insert into public.guest_diets (guest_id, wedding_id, full_name)
select id, wedding_id, btrim(full_name)
from public.guests
where char_length(btrim(full_name)) between 1 and 120
on conflict (guest_id) do nothing;
