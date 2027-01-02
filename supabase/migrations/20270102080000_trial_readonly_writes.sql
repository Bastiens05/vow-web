-- Lecture seule prestataire après la fin d'essai, sans abonnement.
-- Fichier de migration seulement : ne pas appliquer depuis cette PR.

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
  -- Comptes créés avant les règles de 2027 : trial_started_at reste vide, jamais bloqués.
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

revoke all on function public.vendor_writes_allowed() from public;
grant execute on function public.vendor_writes_allowed() to authenticated;

do $$
declare
  target text;
begin
  foreach target in array array[
    'weddings',
    'quotes',
    'invoices',
    'deposits',
    'documents',
    'vendor_offers',
    'vendor_photos',
    'vendor_profiles',
    'vendor_billing_identity',
    'vendor_activity',
    'gallery_photos',
    'deliveries',
    'delivery_files',
    'leads',
    'signature_requests',
    'vendor_ai_settings',
    'vendor_agent_names',
    'vendor_price_inputs',
    'notification_preferences',
    'venue_scout_notes'
  ]
  loop
    if not exists (
      select 1 from information_schema.tables
      where table_schema = 'public' and table_name = target
    ) then
      continue;
    end if;
    execute format('drop policy if exists %I on public.%I', target || '_readonly_insert', target);
    execute format('drop policy if exists %I on public.%I', target || '_readonly_update', target);
    execute format('drop policy if exists %I on public.%I', target || '_readonly_delete', target);
    execute format(
      'create policy %I on public.%I as restrictive for insert to authenticated with check (public.vendor_writes_allowed())',
      target || '_readonly_insert',
      target
    );
    execute format(
      'create policy %I on public.%I as restrictive for update to authenticated using (public.vendor_writes_allowed()) with check (public.vendor_writes_allowed())',
      target || '_readonly_update',
      target
    );
    execute format(
      'create policy %I on public.%I as restrictive for delete to authenticated using (public.vendor_writes_allowed())',
      target || '_readonly_delete',
      target
    );
  end loop;
end;
$$;
