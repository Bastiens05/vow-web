-- Cession de droits d'auteur sur les devis et factures photographe.
-- Fichier de migration seulement : ne pas appliquer depuis cette PR.

create table if not exists public.copyright_assignments (
  id uuid primary key default gen_random_uuid(),
  vendor_id uuid not null references public.vendor_profiles (id) on delete cascade,
  wedding_id uuid not null references public.weddings (id) on delete cascade,
  quote_id uuid references public.quotes (id) on delete cascade,
  invoice_id uuid references public.invoices (id) on delete set null,
  usage text not null,
  payload jsonb not null default '{}'::jsonb,
  clause_text text not null default '',
  clause_version text not null default '2027-01-02',
  vat_exempt boolean not null default true,
  vat_rate integer not null default 0,
  amount_cents integer not null default 0,
  price_mode text not null default 'included',
  accepted_at timestamptz,
  accepted_by uuid references public.profiles (id),
  frozen_at timestamptz,
  created_at timestamptz not null default now(),
  constraint copyright_assignments_usage check (usage in ('private', 'social', 'commercial', 'custom')),
  constraint copyright_assignments_price check (price_mode in ('included', 'separate')),
  constraint copyright_assignments_vat check (vat_rate in (0, 10, 20)),
  constraint copyright_assignments_amount check (amount_cents >= 0)
);

create index if not exists copyright_assignments_quote_idx on public.copyright_assignments (quote_id);
create index if not exists copyright_assignments_invoice_idx on public.copyright_assignments (invoice_id);

alter table public.copyright_assignments enable row level security;

grant select, insert, update, delete on public.copyright_assignments to authenticated;
grant select, insert, update, delete on public.copyright_assignments to service_role;

drop policy if exists copyright_assignments_select on public.copyright_assignments;
create policy copyright_assignments_select on public.copyright_assignments
  for select to authenticated
  using (public.owns_vendor(vendor_id) or public.is_wedding_couple(wedding_id));

drop policy if exists copyright_assignments_write on public.copyright_assignments;
create policy copyright_assignments_write on public.copyright_assignments
  for all to authenticated
  using (public.owns_vendor(vendor_id))
  with check (public.owns_vendor(vendor_id) and public.is_wedding_vendor(wedding_id));

drop policy if exists copyright_assignments_couple_accept on public.copyright_assignments;
create policy copyright_assignments_couple_accept on public.copyright_assignments
  for update to authenticated
  using (public.is_wedding_couple(wedding_id))
  with check (public.is_wedding_couple(wedding_id));
