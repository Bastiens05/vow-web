-- Import CSV clients, mariages et devis. Fichier de migration seulement : ne pas appliquer depuis cette PR.
-- Aucun e-mail n'est envoyé par ces tables. L'annulation du dernier import passe par undo_last_client_import.

create table if not exists public.vendor_client_imports (
  id uuid primary key default gen_random_uuid(),
  vendor_id uuid not null references public.vendor_profiles (id) on delete cascade,
  created_by uuid not null references public.profiles (id) on delete restrict,
  status text not null default 'completed',
  mapping jsonb not null default '{}'::jsonb,
  report jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  undone_at timestamptz,
  constraint vendor_client_imports_status check (status in ('completed', 'undone'))
);

create table if not exists public.vendor_client_import_rows (
  id uuid primary key default gen_random_uuid(),
  import_id uuid not null references public.vendor_client_imports (id) on delete cascade,
  vendor_id uuid not null references public.vendor_profiles (id) on delete cascade,
  wedding_id uuid references public.weddings (id) on delete set null,
  quote_id uuid references public.quotes (id) on delete set null,
  invitation_id uuid references public.invitations (id) on delete set null,
  created_wedding boolean not null default false,
  action text not null,
  email text not null default '',
  wedding_date date,
  detail text not null default '',
  constraint vendor_client_import_rows_action check (action in ('create', 'attach', 'skip'))
);

create index if not exists vendor_client_imports_vendor_created_idx
  on public.vendor_client_imports (vendor_id, created_at desc);
create index if not exists vendor_client_import_rows_import_idx
  on public.vendor_client_import_rows (import_id);

alter table public.vendor_client_imports enable row level security;
alter table public.vendor_client_import_rows enable row level security;

grant select, insert, update on public.vendor_client_imports to authenticated;
grant select, insert, update, delete on public.vendor_client_import_rows to authenticated;
grant select, insert, update, delete on public.vendor_client_imports to service_role;
grant select, insert, update, delete on public.vendor_client_import_rows to service_role;

drop policy if exists vendor_client_imports_owner on public.vendor_client_imports;
create policy vendor_client_imports_owner on public.vendor_client_imports
  for all to authenticated
  using (public.owns_vendor(vendor_id))
  with check (public.owns_vendor(vendor_id) and created_by = (select auth.uid()));

drop policy if exists vendor_client_import_rows_owner on public.vendor_client_import_rows;
create policy vendor_client_import_rows_owner on public.vendor_client_import_rows
  for all to authenticated
  using (public.owns_vendor(vendor_id))
  with check (public.owns_vendor(vendor_id));

create or replace function public.undo_last_client_import()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  vid uuid;
  batch public.vendor_client_imports%rowtype;
  rec record;
  removed_weddings integer := 0;
  removed_quotes integer := 0;
begin
  if uid is null then
    raise exception 'Authentification requise';
  end if;
  if not public.vendor_writes_allowed() then
    raise exception 'Compte en lecture seule' using errcode = '42501';
  end if;

  select id into vid from public.vendor_profiles where user_id = uid;
  if vid is null then
    raise exception 'Réservé aux prestataires';
  end if;

  select * into batch
  from public.vendor_client_imports
  where vendor_id = vid and status = 'completed'
  order by created_at desc
  limit 1;

  if batch.id is null then
    return jsonb_build_object('ok', false, 'error', 'Aucun import à annuler.');
  end if;

  for rec in
    select * from public.vendor_client_import_rows where import_id = batch.id
  loop
    if rec.quote_id is not null then
      delete from public.quotes
      where id = rec.quote_id and vendor_id = vid and status = 'draft';
      if found then
        removed_quotes := removed_quotes + 1;
      end if;
    end if;
    if rec.created_wedding and rec.wedding_id is not null then
      delete from public.weddings
      where id = rec.wedding_id and created_by = uid;
      if found then
        removed_weddings := removed_weddings + 1;
      end if;
    end if;
  end loop;

  update public.vendor_client_imports
  set status = 'undone', undone_at = now()
  where id = batch.id;

  return jsonb_build_object(
    'ok', true,
    'importId', batch.id,
    'removedWeddings', removed_weddings,
    'removedQuotes', removed_quotes
  );
end;
$$;

revoke all on function public.undo_last_client_import() from public, anon;
grant execute on function public.undo_last_client_import() to authenticated;
