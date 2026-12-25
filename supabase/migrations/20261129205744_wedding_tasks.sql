-- Applied.
-- The couple's retroplanning. Vendors cannot read it.

create table if not exists public.wedding_tasks (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references public.weddings (id) on delete cascade,
  title text not null,
  due_on date not null,
  done boolean not null default false,
  source_key text,
  removed boolean not null default false,
  created_at timestamptz not null default now(),
  constraint wedding_tasks_title check (char_length(btrim(title)) between 2 and 160),
  constraint wedding_tasks_source check (source_key is null or char_length(source_key) between 2 and 40)
);

create unique index if not exists wedding_tasks_source_idx
  on public.wedding_tasks (wedding_id, source_key)
  where source_key is not null;

create index if not exists wedding_tasks_wedding_idx
  on public.wedding_tasks (wedding_id, due_on);

alter table public.wedding_tasks enable row level security;
revoke all on table public.wedding_tasks from public, anon;
grant select, insert, update, delete on table public.wedding_tasks to authenticated;

drop policy if exists wedding_tasks_select on public.wedding_tasks;
create policy wedding_tasks_select on public.wedding_tasks
  for select to authenticated
  using (public.is_wedding_couple(wedding_id));

drop policy if exists wedding_tasks_insert on public.wedding_tasks;
create policy wedding_tasks_insert on public.wedding_tasks
  for insert to authenticated
  with check (public.is_wedding_couple(wedding_id));

drop policy if exists wedding_tasks_update on public.wedding_tasks;
create policy wedding_tasks_update on public.wedding_tasks
  for update to authenticated
  using (public.is_wedding_couple(wedding_id))
  with check (public.is_wedding_couple(wedding_id));

drop policy if exists wedding_tasks_delete on public.wedding_tasks;
create policy wedding_tasks_delete on public.wedding_tasks
  for delete to authenticated
  using (public.is_wedding_couple(wedding_id));
