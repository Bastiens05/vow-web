-- Replayable. Not applied yet.
-- Postes de budget du couple, prévus, réels et acomptes.
-- Aucun prestataire ne lit ces tables : seule la politique couple existe.

create table if not exists public.budget_posts (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references public.weddings (id) on delete cascade,
  category text not null default '',
  label text not null,
  planned_cents integer not null default 0,
  actual_cents integer not null default 0,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  constraint budget_posts_label check (char_length(btrim(label)) between 1 and 80),
  constraint budget_posts_category check (char_length(category) <= 40),
  constraint budget_posts_planned check (planned_cents >= 0 and planned_cents <= 100000000),
  constraint budget_posts_actual check (actual_cents >= 0 and actual_cents <= 100000000),
  constraint budget_posts_order check (sort_order between 0 and 200)
);

create unique index if not exists budget_posts_trade_idx
  on public.budget_posts (wedding_id, category)
  where category <> '';

create unique index if not exists budget_posts_label_idx
  on public.budget_posts (wedding_id, lower(label));

create index if not exists budget_posts_wedding_idx
  on public.budget_posts (wedding_id, sort_order);

create table if not exists public.budget_deposits (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.budget_posts (id) on delete cascade,
  wedding_id uuid not null references public.weddings (id) on delete cascade,
  amount_cents integer not null,
  due_on date,
  paid_on date,
  created_at timestamptz not null default now(),
  constraint budget_deposits_amount check (amount_cents > 0 and amount_cents <= 100000000)
);

create index if not exists budget_deposits_post_idx on public.budget_deposits (post_id);
create index if not exists budget_deposits_wedding_idx on public.budget_deposits (wedding_id, due_on);

alter table public.budget_posts enable row level security;
alter table public.budget_deposits enable row level security;

revoke all on table public.budget_posts from public, anon;
revoke all on table public.budget_deposits from public, anon;
grant select, insert, update, delete on table public.budget_posts to authenticated;
grant select, insert, update, delete on table public.budget_deposits to authenticated;

drop policy if exists budget_posts_couple on public.budget_posts;
create policy budget_posts_couple on public.budget_posts
  for all to authenticated
  using (public.is_wedding_couple(wedding_id))
  with check (public.is_wedding_couple(wedding_id));

drop policy if exists budget_deposits_couple on public.budget_deposits;
create policy budget_deposits_couple on public.budget_deposits
  for all to authenticated
  using (public.is_wedding_couple(wedding_id))
  with check (public.is_wedding_couple(wedding_id));

create or replace function public.budget_deposits_bind()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  wid uuid;
begin
  if tg_op = 'UPDATE' and new.post_id is distinct from old.post_id then
    raise exception 'Ce poste ne peut pas changer';
  end if;
  select wedding_id into wid from public.budget_posts where id = new.post_id;
  if wid is null then
    raise exception 'Poste introuvable';
  end if;
  new.wedding_id := wid;
  return new;
end;
$$;

revoke all on function public.budget_deposits_bind() from public, anon;
grant execute on function public.budget_deposits_bind() to authenticated;

drop trigger if exists budget_deposits_bind_row on public.budget_deposits;
create trigger budget_deposits_bind_row
  before insert or update on public.budget_deposits
  for each row execute function public.budget_deposits_bind();
