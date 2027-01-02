-- Remplace {couple} dans les relances, comme dans l'aperçu.
-- Migration additive. ne pas appliquer depuis cette PR.
-- Ne modifie pas 20270102210000 à 20270102213000, déjà appliquées.

create or replace function public.followup_couple_label(p_wedding uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select trim(both from coalesce(w.partner_one_name, '') || ' & ' || coalesce(w.partner_two_name, ''))
  from public.weddings w
  where w.id = p_wedding;
$$;

create or replace function public.followup_fill(p_text text, p_wedding uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select replace(coalesce(p_text, ''), '{couple}', coalesce(nullif(public.followup_couple_label(p_wedding), ''), 'le couple'));
$$;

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
  filled_subject text;
  filled_body text;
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
        filled_subject := public.followup_fill(setting.subject, target.wedding_id);
        filled_body := public.followup_fill(setting.body, target.wedding_id);
        insert into public.vendor_followup_sends (vendor_id, wedding_id, kind, event_key, to_email, subject, body)
        values (setting.vendor_id, target.wedding_id, setting.kind, event, couple_email, filled_subject, filled_body)
        on conflict (vendor_id, event_key) do nothing;
        get diagnostics inserted = row_count;
        if inserted > 0 then
          insert into public.mail_outbox (kind, to_email, subject, heading, body, button_label, button_url)
          values ('followup', couple_email, filled_subject, filled_subject, filled_body, 'Ouvrir le mariage', site || '/mariage/' || target.wedding_id::text);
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
        filled_subject := public.followup_fill(setting.subject, target.wedding_id);
        filled_body := public.followup_fill(setting.body, target.wedding_id);
        insert into public.vendor_followup_sends (vendor_id, wedding_id, kind, event_key, to_email, subject, body)
        values (setting.vendor_id, target.wedding_id, setting.kind, event, couple_email, filled_subject, filled_body)
        on conflict (vendor_id, event_key) do nothing;
        get diagnostics inserted = row_count;
        if inserted > 0 then
          insert into public.mail_outbox (kind, to_email, subject, heading, body, button_label, button_url)
          values ('followup', couple_email, filled_subject, filled_subject, filled_body, 'Ouvrir le mariage', site || '/mariage/' || target.wedding_id::text);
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
        filled_subject := public.followup_fill(setting.subject, target.wedding_id);
        filled_body := public.followup_fill(setting.body, target.wedding_id);
        insert into public.vendor_followup_sends (vendor_id, wedding_id, kind, event_key, to_email, subject, body)
        values (setting.vendor_id, target.wedding_id, setting.kind, event, couple_email, filled_subject, filled_body)
        on conflict (vendor_id, event_key) do nothing;
        get diagnostics inserted = row_count;
        if inserted > 0 then
          insert into public.mail_outbox (kind, to_email, subject, heading, body, button_label, button_url)
          values ('followup', couple_email, filled_subject, filled_subject, filled_body, 'Ouvrir le questionnaire', site || '/mariage/' || target.wedding_id::text || '/questions');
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
        filled_subject := public.followup_fill(setting.subject, target.wedding_id);
        filled_body := public.followup_fill(setting.body, target.wedding_id);
        insert into public.vendor_followup_sends (vendor_id, wedding_id, kind, event_key, to_email, subject, body)
        values (setting.vendor_id, target.wedding_id, setting.kind, event, couple_email, filled_subject, filled_body)
        on conflict (vendor_id, event_key) do nothing;
        get diagnostics inserted = row_count;
        if inserted > 0 then
          insert into public.mail_outbox (kind, to_email, subject, heading, body, button_label, button_url)
          values ('followup', couple_email, filled_subject, filled_subject, filled_body, 'Ouvrir la galerie', site || '/mariage/' || target.wedding_id::text || '/galerie');
          queued := queued + 1;
        end if;
      end loop;
    end if;
  end loop;

  return queued;
end;
$$;

revoke all on function public.followup_couple_label(uuid) from public, anon, authenticated;
grant execute on function public.followup_couple_label(uuid) to service_role;
revoke all on function public.followup_fill(text, uuid) from public, anon, authenticated;
grant execute on function public.followup_fill(text, uuid) to service_role;
revoke all on function public.run_vendor_followups(text, date) from public, anon, authenticated;
grant execute on function public.run_vendor_followups(text, date) to service_role;
