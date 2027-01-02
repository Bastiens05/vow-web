-- Relances automatiques réglables. Toutes éteintes par défaut. Envoi via mail_outbox, idempotent.
-- Fichier de migration seulement : ne pas appliquer depuis cette PR.

alter table public.mail_outbox drop constraint if exists mail_outbox_kind;
alter table public.mail_outbox
  add constraint mail_outbox_kind check (kind in ('lead', 'reminder', 'deposit', 'appointment', 'quote', 'message', 'document', 'invitation', 'followup'));

create table if not exists public.vendor_followup_settings (
  vendor_id uuid not null references public.vendor_profiles (id) on delete cascade,
  kind text not null,
  enabled boolean not null default false,
  delay_days integer not null default 0,
  subject text not null,
  body text not null,
  confirmed_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (vendor_id, kind),
  constraint vendor_followup_settings_kind check (kind in ('deposit_unpaid', 'balance_d30', 'questionnaire_m3', 'gallery_expiry')),
  constraint vendor_followup_settings_delay check (delay_days between 0 and 90),
  constraint vendor_followup_settings_subject check (char_length(btrim(subject)) between 2 and 180),
  constraint vendor_followup_settings_body check (char_length(btrim(body)) between 2 and 2000)
);

create table if not exists public.vendor_followup_sends (
  id uuid primary key default gen_random_uuid(),
  vendor_id uuid not null references public.vendor_profiles (id) on delete cascade,
  wedding_id uuid not null references public.weddings (id) on delete cascade,
  kind text not null,
  event_key text not null,
  to_email text not null,
  subject text not null,
  body text not null,
  status text not null default 'queued',
  created_at timestamptz not null default now(),
  constraint vendor_followup_sends_kind check (kind in ('deposit_unpaid', 'balance_d30', 'questionnaire_m3', 'gallery_expiry')),
  constraint vendor_followup_sends_status check (status in ('queued', 'skipped')),
  unique (vendor_id, event_key)
);

create index if not exists vendor_followup_sends_wedding_idx
  on public.vendor_followup_sends (wedding_id, created_at desc);

alter table public.vendor_followup_settings enable row level security;
alter table public.vendor_followup_sends enable row level security;

grant select, insert, update on public.vendor_followup_settings to authenticated;
grant select on public.vendor_followup_sends to authenticated;
grant select, insert, update, delete on public.vendor_followup_settings to service_role;
grant select, insert, update, delete on public.vendor_followup_sends to service_role;

drop policy if exists vendor_followup_settings_owner on public.vendor_followup_settings;
create policy vendor_followup_settings_owner on public.vendor_followup_settings
  for all to authenticated
  using (public.owns_vendor(vendor_id))
  with check (public.owns_vendor(vendor_id));

drop policy if exists vendor_followup_sends_owner on public.vendor_followup_sends;
create policy vendor_followup_sends_owner on public.vendor_followup_sends
  for select to authenticated
  using (
    public.owns_vendor(vendor_id)
    or public.is_wedding_couple(wedding_id)
  );

create or replace function public.run_vendor_followups(p_site text, p_today date default (timezone('Europe/Paris', now()))::date)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  queued integer := 0;
  site text := rtrim(coalesce(p_site, ''), '/');
  setting record;
  target record;
  couple_email text;
  stamp text;
  event text;
  inserted integer;
begin
  if site !~ '^https?://[^/]+$' then
    return 0;
  end if;

  for setting in
    select s.*, v.user_id
    from public.vendor_followup_settings s
    join public.vendor_profiles v on v.id = s.vendor_id
    where s.enabled
      and s.confirmed_at is not null
  loop
    if setting.kind = 'deposit_unpaid' then
      for target in
        select d.wedding_id, d.due_on, w.partner_one_name, w.partner_two_name
        from public.deposits d
        join public.weddings w on w.id = d.wedding_id
        where d.vendor_id = setting.vendor_id
          and d.status in ('pending', 'reminded')
          and d.due_on + setting.delay_days <= p_today
      loop
        stamp := target.due_on::text;
        event := setting.kind || ':' || target.wedding_id::text || ':' || stamp;
        couple_email := public.followup_couple_email(target.wedding_id);
        if couple_email is null then
          continue;
        end if;
        insert into public.vendor_followup_sends (vendor_id, wedding_id, kind, event_key, to_email, subject, body)
        values (setting.vendor_id, target.wedding_id, setting.kind, event, couple_email, setting.subject, setting.body)
        on conflict (vendor_id, event_key) do nothing;
        get diagnostics inserted = row_count;
        if inserted > 0 then
          insert into public.mail_outbox (kind, to_email, subject, heading, body, button_label, button_url)
          values ('followup', couple_email, setting.subject, setting.subject, setting.body, 'Ouvrir le mariage', site || '/mariage/' || target.wedding_id::text);
          queued := queued + 1;
        end if;
      end loop;
    elsif setting.kind = 'balance_d30' then
      for target in
        select w.id as wedding_id, w.wedding_date
        from public.weddings w
        join public.wedding_members m on m.wedding_id = w.id and m.user_id = setting.user_id and m.member_role = 'vendor'
        where w.wedding_date is not null
          and w.is_demo is not true
          and p_today >= (w.wedding_date - 30 + setting.delay_days)
          and p_today < w.wedding_date
          and exists (
            select 1 from public.invoices i
            where i.wedding_id = w.id and i.vendor_id = setting.vendor_id and i.status = 'pending'
          )
      loop
        stamp := target.wedding_date::text;
        event := setting.kind || ':' || target.wedding_id::text || ':' || stamp;
        couple_email := public.followup_couple_email(target.wedding_id);
        if couple_email is null then
          continue;
        end if;
        insert into public.vendor_followup_sends (vendor_id, wedding_id, kind, event_key, to_email, subject, body)
        values (setting.vendor_id, target.wedding_id, setting.kind, event, couple_email, setting.subject, setting.body)
        on conflict (vendor_id, event_key) do nothing;
        get diagnostics inserted = row_count;
        if inserted > 0 then
          insert into public.mail_outbox (kind, to_email, subject, heading, body, button_label, button_url)
          values ('followup', couple_email, setting.subject, setting.subject, setting.body, 'Ouvrir le mariage', site || '/mariage/' || target.wedding_id::text);
          queued := queued + 1;
        end if;
      end loop;
    elsif setting.kind = 'questionnaire_m3' then
      for target in
        select w.id as wedding_id, w.wedding_date
        from public.weddings w
        join public.wedding_members m on m.wedding_id = w.id and m.user_id = setting.user_id and m.member_role = 'vendor'
        join public.questionnaires q on q.wedding_id = w.id and q.vendor_id = setting.vendor_id
        where w.wedding_date is not null
          and w.is_demo is not true
          and q.status = 'sent'
          and p_today >= ((w.wedding_date - interval '3 months')::date + setting.delay_days)
          and p_today < w.wedding_date
      loop
        stamp := target.wedding_date::text;
        event := setting.kind || ':' || target.wedding_id::text || ':' || stamp;
        couple_email := public.followup_couple_email(target.wedding_id);
        if couple_email is null then
          continue;
        end if;
        insert into public.vendor_followup_sends (vendor_id, wedding_id, kind, event_key, to_email, subject, body)
        values (setting.vendor_id, target.wedding_id, setting.kind, event, couple_email, setting.subject, setting.body)
        on conflict (vendor_id, event_key) do nothing;
        get diagnostics inserted = row_count;
        if inserted > 0 then
          insert into public.mail_outbox (kind, to_email, subject, heading, body, button_label, button_url)
          values ('followup', couple_email, setting.subject, setting.subject, setting.body, 'Ouvrir le questionnaire', site || '/mariage/' || target.wedding_id::text || '/questions');
          queued := queued + 1;
        end if;
      end loop;
    elsif setting.kind = 'gallery_expiry' then
      for target in
        select gs.wedding_id, gs.guest_expires_at
        from public.gallery_settings gs
        join public.wedding_members m on m.wedding_id = gs.wedding_id and m.user_id = setting.user_id and m.member_role = 'vendor'
        where gs.guest_expires_at is not null
          and p_today >= ((gs.guest_expires_at at time zone 'Europe/Paris')::date - setting.delay_days)
          and p_today < (gs.guest_expires_at at time zone 'Europe/Paris')::date
      loop
        stamp := (target.guest_expires_at at time zone 'Europe/Paris')::date::text;
        event := setting.kind || ':' || target.wedding_id::text || ':' || stamp;
        couple_email := public.followup_couple_email(target.wedding_id);
        if couple_email is null then
          continue;
        end if;
        insert into public.vendor_followup_sends (vendor_id, wedding_id, kind, event_key, to_email, subject, body)
        values (setting.vendor_id, target.wedding_id, setting.kind, event, couple_email, setting.subject, setting.body)
        on conflict (vendor_id, event_key) do nothing;
        get diagnostics inserted = row_count;
        if inserted > 0 then
          insert into public.mail_outbox (kind, to_email, subject, heading, body, button_label, button_url)
          values ('followup', couple_email, setting.subject, setting.subject, setting.body, 'Ouvrir la galerie', site || '/mariage/' || target.wedding_id::text || '/galerie');
          queued := queued + 1;
        end if;
      end loop;
    end if;
  end loop;

  return queued;
end;
$$;

create or replace function public.followup_couple_email(p_wedding uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select email from (
    select p.email as email, 1 as rank
    from public.wedding_members m
    join public.profiles p on p.id = m.user_id
    where m.wedding_id = p_wedding
      and m.member_role = 'couple'
      and p.email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'
    union all
    select i.email, 2
    from public.invitations i
    where i.wedding_id = p_wedding
      and i.invited_role = 'couple'
      and i.email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'
  ) found
  order by rank
  limit 1;
$$;

revoke all on function public.run_vendor_followups(text, date) from public, anon, authenticated;
grant execute on function public.run_vendor_followups(text, date) to service_role;
revoke all on function public.followup_couple_email(uuid) from public, anon, authenticated;
grant execute on function public.followup_couple_email(uuid) to service_role;
