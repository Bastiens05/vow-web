-- Isolation avant les tests externes.
-- Fichier additif et réversible. Ne pas appliquer depuis cette PR.
--
-- Retour arrière :
--   grant execute on function public.run_due_reminders() to anon, authenticated;
--   grant execute on function public.run_deposit_reminders() to anon, authenticated;
--   grant execute on function public.due_day_briefs(date) to anon, authenticated;
--   grant execute on function public.mark_brief_sent(uuid, uuid, date) to anon, authenticated;
--   grant execute on function public.due_weather_weddings() to anon, authenticated;
--   grant execute on function public.record_weather_alert(uuid, text) to anon, authenticated;
--   grant execute on function public.set_venue_point(uuid, double precision, double precision) to anon, authenticated;
--   grant execute on function public.rebuild_cashflow() to anon, authenticated;
--   grant truncate, trigger, references on all tables in schema public to anon, authenticated;
--   (puis restaurer les définitions précédentes de can_read_wedding_file et des policies delete_own)

-- Colonne déjà ajoutée en production par 20270102190000. Idempotente sur main,
-- où cette colonne n'existe pas encore. Type et défaut identiques à la PR 115.
alter table public.vendor_billing
  add column if not exists beta_tester boolean not null default false;

-- Les crons lisaient ces fonctions avec la clé anon. Un visiteur pouvait donc
-- lire les e-mails des briefs, déclencher les rappels, ou écrire une alerte
-- dans n'importe quel mariage.
revoke all on function public.run_due_reminders() from public, anon, authenticated;
revoke all on function public.run_deposit_reminders() from public, anon, authenticated;
revoke all on function public.due_day_briefs(date) from public, anon, authenticated;
revoke all on function public.mark_brief_sent(uuid, uuid, date) from public, anon, authenticated;
revoke all on function public.due_weather_weddings() from public, anon, authenticated;
revoke all on function public.record_weather_alert(uuid, text) from public, anon, authenticated;
revoke all on function public.set_venue_point(uuid, double precision, double precision) from public, anon, authenticated;
revoke all on function public.rebuild_cashflow() from public, anon, authenticated;

grant execute on function public.run_due_reminders() to service_role;
grant execute on function public.run_deposit_reminders() to service_role;
grant execute on function public.due_day_briefs(date) to service_role;
grant execute on function public.mark_brief_sent(uuid, uuid, date) to service_role;
grant execute on function public.due_weather_weddings() to service_role;
grant execute on function public.record_weather_alert(uuid, text) to service_role;
grant execute on function public.set_venue_point(uuid, double precision, double precision) to service_role;
grant execute on function public.rebuild_cashflow() to service_role;

-- TRUNCATE contourne la RLS. PostgREST ne l'expose pas, mais le droit restait
-- accordé à anon et authenticated.
do $$
declare
  t text;
begin
  for t in
    select tablename from pg_tables where schemaname = 'public'
  loop
    execute format('revoke truncate, trigger, references on table public.%I from anon, authenticated', t);
  end loop;
end;
$$;

-- Le rôle service et le propriétaire SQL n'ont pas d'auth.uid(). Sans cette
-- exception, un insert service_role dans wedding_members lève « lecture seule ».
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
    return current_user in ('postgres', 'service_role', 'supabase_admin');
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
  -- Même règle que 20270102190000 : un compte historique sans essai reste
  -- ouvert, sauf s'il est marqué testeur beta.
  if bill.trial_started_at is null and coalesce(bill.beta_tester, false) = false then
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

revoke all on function public.vendor_writes_allowed() from public, anon;
grant execute on function public.vendor_writes_allowed() to authenticated, service_role;

-- Un fichier n'est lisible par son déposant que s'il est encore membre du mariage.
create or replace function public.can_read_wedding_file(object_name text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_wedding_couple(public.storage_wedding_id(object_name))
    or (
      (storage.foldername(object_name))[2] = (select auth.uid())::text
      and public.is_wedding_member(public.storage_wedding_id(object_name))
    )
    or (
      public.is_wedding_vendor(public.storage_wedding_id(object_name))
      and coalesce((storage.foldername(object_name))[1], '') <> 'coffre'
    )
    or exists (
      select 1
      from public.documents d
      join public.document_shares s on s.document_id = d.id
      where d.storage_path = object_name
        and s.vendor_user_id = (select auth.uid())
    );
$$;

drop policy if exists wedding_documents_delete_own on storage.objects;
create policy wedding_documents_delete_own on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'wedding-documents'
    and (storage.foldername(name))[2] = (auth.uid())::text
    and public.is_wedding_member(public.storage_wedding_id(name))
  );

drop policy if exists wedding_gallery_delete_own on storage.objects;
create policy wedding_gallery_delete_own on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'wedding-gallery'
    and (storage.foldername(name))[2] = (auth.uid())::text
    and public.is_wedding_member(public.storage_wedding_id(name))
  );

-- Le bucket reste public pour les URL connues des vitrines publiées.
-- En revanche, lister les objets exige une session : anon ne parcourt plus le bucket.
drop policy if exists vendor_media_public_read on storage.objects;
drop policy if exists vendor_media_authenticated_read on storage.objects;
create policy vendor_media_authenticated_read on storage.objects
  for select to authenticated
  using (bucket_id = 'vendor-media');
