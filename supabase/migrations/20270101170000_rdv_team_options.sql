-- Premier rendez-vous, fil d'équipe et options de formules. Idempotent. Non appliqué.

create table if not exists public.vendor_rdv_answers (
  vendor_id uuid not null references public.vendor_profiles (id) on delete cascade,
  question_index integer not null,
  fallback text not null default '',
  note text not null default '',
  updated_at timestamptz not null default now(),
  primary key (vendor_id, question_index),
  constraint vendor_rdv_answers_question check (question_index between 1 and 40),
  constraint vendor_rdv_answers_fallback check (char_length(fallback) <= 40),
  constraint vendor_rdv_answers_note check (char_length(note) <= 2000)
);

alter table public.vendor_rdv_answers enable row level security;
grant select, insert, update, delete on public.vendor_rdv_answers to authenticated;

drop policy if exists vendor_rdv_answers_owner on public.vendor_rdv_answers;
create policy vendor_rdv_answers_owner on public.vendor_rdv_answers
  for all to authenticated
  using (public.owns_vendor(vendor_id))
  with check (public.owns_vendor(vendor_id));

create table if not exists public.vendor_offer_options (
  id uuid primary key default gen_random_uuid(),
  vendor_id uuid not null references public.vendor_profiles (id) on delete cascade,
  title text not null,
  description text not null default '',
  price_cents integer not null default 0,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  constraint vendor_offer_options_title check (char_length(btrim(title)) between 2 and 120),
  constraint vendor_offer_options_price check (price_cents >= 0)
);

alter table public.vendor_offer_options enable row level security;
grant select, insert, update, delete on public.vendor_offer_options to authenticated;

drop policy if exists vendor_offer_options_owner on public.vendor_offer_options;
create policy vendor_offer_options_owner on public.vendor_offer_options
  for all to authenticated
  using (public.owns_vendor(vendor_id))
  with check (public.owns_vendor(vendor_id));

-- Marqueur : une fois posé, une liste d'options vide reste vide.
create table if not exists public.vendor_offer_options_state (
  vendor_id uuid primary key references public.vendor_profiles (id) on delete cascade,
  initialized_at timestamptz not null default now()
);

alter table public.vendor_offer_options_state enable row level security;
grant select, insert, update, delete on public.vendor_offer_options_state to authenticated;

drop policy if exists vendor_offer_options_state_owner on public.vendor_offer_options_state;
create policy vendor_offer_options_state_owner on public.vendor_offer_options_state
  for all to authenticated
  using (public.owns_vendor(vendor_id))
  with check (public.owns_vendor(vendor_id));

-- Copie unique des options déjà enregistrées dans vendor_offers.
-- Les lignes d'origine restent en place. Un second passage ne restaure pas
-- une option ensuite modifiée ou retirée.
insert into public.vendor_offer_options (vendor_id, title, description, price_cents, sort_order)
select
  o.vendor_id,
  o.title,
  btrim(substr(o.description, char_length('__ringlink_option__') + 1)),
  coalesce(o.price_cents, 0),
  o.sort_order
from public.vendor_offers o
where starts_with(o.description, '__ringlink_option__')
  and char_length(btrim(o.title)) between 2 and 120
  and not exists (
    select 1
    from public.vendor_offer_options_state s
    where s.vendor_id = o.vendor_id
  );

insert into public.vendor_offer_options_state (vendor_id)
select distinct o.vendor_id
from public.vendor_offers o
where starts_with(o.description, '__ringlink_option__')
on conflict (vendor_id) do nothing;

alter table public.messages
  add column if not exists channel text not null default 'couple';

alter table public.messages
  drop constraint if exists messages_channel_check;
alter table public.messages
  add constraint messages_channel_check check (channel in ('couple', 'team'));

alter table public.messages
  add column if not exists attachment_path text,
  add column if not exists attachment_name text,
  add column if not exists attachment_mime text;

create or replace function public.copy_vendor_document_requests(p_wedding uuid, p_vendor uuid, p_notify boolean default true)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  wedding_day date;
  vendor_user uuid;
  studio text;
  added integer := 0;
  couple uuid;
begin
  select w.wedding_date, v.user_id, nullif(btrim(v.business_name), '')
    into wedding_day, vendor_user, studio
  from public.weddings w
  join public.vendor_profiles v on v.id = p_vendor
  where w.id = p_wedding;
  if vendor_user is null then
    return 0;
  end if;
  if not exists (
    select 1 from public.wedding_members
    where wedding_id = p_wedding and member_role = 'couple'
  ) then
    return 0;
  end if;
  if not exists (
    select 1 from public.wedding_members
    where wedding_id = p_wedding and user_id = vendor_user and member_role = 'vendor'
  ) then
    return 0;
  end if;

  insert into public.wedding_document_requests (
    wedding_id, vendor_id, template_id, title, note, required, due_on, position
  )
  select
    p_wedding,
    t.vendor_id,
    t.id,
    t.title,
    t.note,
    t.required,
    case
      when t.offset_days is null or wedding_day is null then null
      else (wedding_day + t.offset_days)
    end,
    t.position
  from public.vendor_document_templates t
  where t.vendor_id = p_vendor
    and t.title not like '\_\_ringlink\_%' escape '\'
    and not exists (
      select 1 from public.wedding_document_requests r
      where r.wedding_id = p_wedding and r.template_id = t.id
    );
  get diagnostics added = row_count;
  if added = 0 or not p_notify then
    return added;
  end if;

  for couple in
    select user_id from public.wedding_members
    where wedding_id = p_wedding and member_role = 'couple'
  loop
    insert into public.wedding_notifications (wedding_id, author_id, kind, body, recipient_user_id)
    values (
      p_wedding,
      vendor_user,
      'reminder',
      left(
        coalesce(studio, 'Votre prestataire') || ' vous demande ' ||
        case when added = 1 then '1 document.' else added::text || ' documents.' end,
        500
      ),
      couple
    );
  end loop;
  return added;
end;
$$;

revoke all on function public.copy_vendor_document_requests(uuid, uuid, boolean) from public, anon, authenticated;
