-- Annulation additive du programme testeurs. Ne pas exécuter depuis cette PR.
delete from public.comp_plan_emails where email = 'arganne.photos@gmail.com';
-- Remet vendor_writes_allowed à la version lecture seule d'essai.

drop trigger if exists weddings_guard_beta_tester on public.weddings;
drop function if exists public.guard_beta_tester_couple_data();
drop function if exists public.mark_beta_feedback_notices_seen();
drop function if exists public.mark_beta_feedback_treated(uuid);
drop function if exists public.submit_beta_feedback(text, text, text, text, text);
drop function if exists public.beta_tester_accepted();
drop function if exists public.accept_beta_tester_invite(text, boolean, boolean, boolean, boolean);
drop function if exists public.revoke_beta_tester_invite(uuid);
drop function if exists public.create_beta_tester_invite(text, text, text, text, boolean);
drop function if exists public.create_beta_tester_invite(text, text, text, text);
drop function if exists public.lookup_beta_tester_invite(text);
drop function if exists public.founder_offer_taken();
drop function if exists public.beta_tester_places_taken();

drop policy if exists beta_feedback_storage_insert on storage.objects;
drop policy if exists beta_feedback_storage_select on storage.objects;
delete from storage.buckets where id = 'beta-feedback';

drop table if exists public.beta_feedback_notice_reads;
drop table if exists public.beta_feedback_notices;
drop table if exists public.beta_feedback;
drop table if exists public.beta_tester_acceptances;
drop table if exists public.beta_tester_invites;
drop table if exists public.beta_tester_settings;

alter table public.vendor_billing
  drop column if exists beta_tester,
  drop column if exists beta_tester_started_at;

alter table public.profiles
  drop column if exists beta_tester;

alter table public.notification_preferences
  drop constraint if exists notification_preferences_event;
alter table public.notification_preferences
  add constraint notification_preferences_event check (
    event_type in (
      'quote_sent',
      'quote_accepted',
      'quote_refused',
      'new_message',
      'document_requested',
      'document_submitted',
      'invitation_accepted',
      'gallery_available',
      'trial',
      'billing'
    )
  );

create or replace function public.vendor_writes_allowed()
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  role_name text;
  vendor uuid;
  bill public.vendor_billing%rowtype;
begin
  if uid is null then
    return false;
  end if;
  if exists (select 1 from public.admins where user_id = uid) then
    return true;
  end if;
  select role into role_name from public.profiles where id = uid;
  if role_name is distinct from 'vendor' then
    return true;
  end if;
  select id into vendor from public.vendor_profiles where user_id = uid;
  if vendor is null then
    return true;
  end if;
  select * into bill from public.vendor_billing where vendor_id = vendor;
  if bill.vendor_id is null then
    return true;
  end if;
  if bill.trial_started_at is null then
    return true;
  end if;
  if bill.status = 'active' then
    return true;
  end if;
  if bill.status = 'tester' and (bill.tester_until is null or bill.tester_until > now()) then
    return true;
  end if;
  if bill.status = 'trialing' and bill.trial_ends_at > now() then
    return true;
  end if;
  return false;
end;
$$;
