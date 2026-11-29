-- Replayable. Not applied yet.
-- Champs simples et brouillon du couple, invisible du prestataire.
-- Le brouillon vit dans sa propre table : un GRANT sur questionnaire_items
-- ne peut pas cacher une colonne au prestataire, qui partage le rôle authenticated.
-- Lecture d'un questionnaire : son auteur, membre de CE mariage, ou le couple
-- une fois le questionnaire envoyé.

alter table public.questionnaire_items
  add column if not exists field_type text not null default 'text',
  add column if not exists choices text not null default '';

alter table public.questionnaire_items
  drop constraint if exists questionnaire_items_field;

alter table public.questionnaire_items
  add constraint questionnaire_items_field
  check (field_type in ('text', 'choice', 'date', 'yesno'));

alter table public.questionnaire_items
  drop constraint if exists questionnaire_items_choices;

alter table public.questionnaire_items
  add constraint questionnaire_items_choices
  check (char_length(choices) <= 500);

create table if not exists public.questionnaire_drafts (
  item_id uuid primary key references public.questionnaire_items (id) on delete cascade,
  wedding_id uuid not null references public.weddings (id) on delete cascade,
  body text not null default '',
  updated_at timestamptz not null default now(),
  constraint questionnaire_drafts_body check (char_length(body) <= 2000)
);

create index if not exists questionnaire_drafts_wedding_idx
  on public.questionnaire_drafts (wedding_id);

alter table public.questionnaire_drafts enable row level security;

revoke all on table public.questionnaire_drafts from public, anon;
grant select, insert, update, delete on table public.questionnaire_drafts to authenticated;

create or replace function public.questionnaire_drafts_bind()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  wid uuid;
begin
  select q.wedding_id into wid
  from public.questionnaire_items i
  join public.questionnaires q on q.id = i.questionnaire_id
  where i.id = new.item_id;
  if wid is null then
    raise exception 'Question introuvable';
  end if;
  new.wedding_id := wid;
  new.updated_at := now();
  return new;
end;
$$;

revoke all on function public.questionnaire_drafts_bind() from public, anon;
grant execute on function public.questionnaire_drafts_bind() to authenticated;

drop trigger if exists questionnaire_drafts_bind_row on public.questionnaire_drafts;
create trigger questionnaire_drafts_bind_row
  before insert or update on public.questionnaire_drafts
  for each row execute function public.questionnaire_drafts_bind();

drop policy if exists questionnaire_drafts_couple on public.questionnaire_drafts;
create policy questionnaire_drafts_couple on public.questionnaire_drafts
  for all to authenticated
  using (public.is_wedding_couple(wedding_id))
  with check (public.is_wedding_couple(wedding_id));

drop policy if exists questionnaires_select on public.questionnaires;
create policy questionnaires_select on public.questionnaires
  for select to authenticated
  using (
    (public.owns_vendor(vendor_id) and public.is_wedding_vendor(wedding_id))
    or (public.is_wedding_couple(wedding_id) and status in ('sent', 'answered'))
  );

drop policy if exists questionnaire_items_select on public.questionnaire_items;
create policy questionnaire_items_select on public.questionnaire_items
  for select to authenticated
  using (
    exists (
      select 1 from public.questionnaires q
      where q.id = questionnaire_id
        and (
          (public.owns_vendor(q.vendor_id) and public.is_wedding_vendor(q.wedding_id))
          or (public.is_wedding_couple(q.wedding_id) and q.status in ('sent', 'answered'))
        )
    )
  );

create or replace function public.guard_questionnaire_item()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  owner uuid;
begin
  select vendor_id into owner from public.questionnaires where id = new.questionnaire_id;
  if public.owns_vendor(owner) then
    new.answer := old.answer;
  else
    new.prompt := old.prompt;
    new.sort_order := old.sort_order;
    new.questionnaire_id := old.questionnaire_id;
    new.field_type := old.field_type;
    new.choices := old.choices;
  end if;
  return new;
end;
$$;

revoke all on function public.guard_questionnaire_item() from public, anon;
grant execute on function public.guard_questionnaire_item() to authenticated;

drop trigger if exists questionnaire_items_guard on public.questionnaire_items;
create trigger questionnaire_items_guard
  before update on public.questionnaire_items
  for each row execute function public.guard_questionnaire_item();

revoke all on function public.guard_questionnaire_item() from public, anon;
grant execute on function public.guard_questionnaire_item() to authenticated;
