-- Statut, nature de cotisations, franchise de TVA et expert-comptable.
-- Ces réponses changent la préparation URSSAF et comptable. Elles ne sont pas déduites du métier.

create table public.vendor_activity (
  vendor_id uuid primary key references public.vendor_profiles (id) on delete cascade,
  legal_status text not null,
  urssaf_nature text not null,
  vat_franchise boolean not null,
  has_accountant boolean not null,
  updated_at timestamptz not null default now(),
  constraint vendor_activity_status check (legal_status in ('auto_entreprise', 'societe')),
  constraint vendor_activity_nature check (urssaf_nature in ('marchandises', 'prestations', 'liberal'))
);

alter table public.vendor_activity enable row level security;

grant select, insert, update on public.vendor_activity to authenticated;

create policy vendor_activity_select on public.vendor_activity
  for select to authenticated
  using (public.owns_vendor(vendor_id));

create policy vendor_activity_insert on public.vendor_activity
  for insert to authenticated
  with check (public.owns_vendor(vendor_id));

create policy vendor_activity_update on public.vendor_activity
  for update to authenticated
  using (public.owns_vendor(vendor_id))
  with check (public.owns_vendor(vendor_id));
