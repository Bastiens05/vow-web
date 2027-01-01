-- Prénoms des trois assistantes IA, choisis par chaque prestataire.
-- Idempotent. Ne pas appliquer tant que Bastien ne l'a pas demandé.

create table if not exists public.vendor_agent_names (
  vendor_id uuid primary key references public.vendor_profiles (id) on delete cascade,
  names jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint vendor_agent_names_object check (jsonb_typeof(names) = 'object')
);

alter table public.vendor_agent_names enable row level security;

grant select, insert, update on public.vendor_agent_names to authenticated;

drop policy if exists vendor_agent_names_select on public.vendor_agent_names;
create policy vendor_agent_names_select on public.vendor_agent_names
  for select to authenticated
  using (public.owns_vendor(vendor_id));

drop policy if exists vendor_agent_names_insert on public.vendor_agent_names;
create policy vendor_agent_names_insert on public.vendor_agent_names
  for insert to authenticated
  with check (public.owns_vendor(vendor_id));

drop policy if exists vendor_agent_names_update on public.vendor_agent_names;
create policy vendor_agent_names_update on public.vendor_agent_names
  for update to authenticated
  using (public.owns_vendor(vendor_id))
  with check (public.owns_vendor(vendor_id));
