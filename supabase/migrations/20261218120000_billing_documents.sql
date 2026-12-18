-- Pièces légales (factures et avoirs) et compléments d'identité.
-- Fichier prêt pour validation. Ne pas l'exécuter tant que Bastien ne l'a pas accepté.
-- Idempotent : on peut le relire sans doubler les colonnes, tables ou politiques.

alter table public.vendor_billing_identity
  add column if not exists legal_name text not null default '';

alter table public.vendor_billing_identity
  add column if not exists vat_number text not null default '';

alter table public.vendor_billing_identity
  add column if not exists vat_on_debit boolean not null default false;

alter table public.vendor_billing_identity
  drop constraint if exists vendor_billing_vat_number;

alter table public.vendor_billing_identity
  add constraint vendor_billing_vat_number
  check (vat_number = '' or vat_number ~ '^FR[0-9A-Z]{2}[0-9]{9}$');

create table if not exists public.billing_sequences (
  vendor_id uuid not null references public.vendor_profiles (id) on delete cascade,
  fiscal_year integer not null,
  kind text not null,
  last_seq integer not null default 0,
  primary key (vendor_id, fiscal_year, kind),
  constraint billing_sequences_kind check (kind in ('invoice', 'credit_note')),
  constraint billing_sequences_year check (fiscal_year between 2020 and 2100),
  constraint billing_sequences_seq check (last_seq >= 0)
);

create table if not exists public.billing_documents (
  id uuid primary key default gen_random_uuid(),
  vendor_id uuid not null references public.vendor_profiles (id) on delete cascade,
  wedding_id uuid not null references public.weddings (id) on delete cascade,
  quote_id uuid references public.quotes (id) on delete set null,
  source_id uuid references public.billing_documents (id) on delete restrict,
  kind text not null,
  status text not null default 'draft',
  fiscal_year integer not null,
  seq integer,
  number_label text,
  client_siren text not null default '',
  operation_nature text not null default 'Prestation de services',
  vat_regime text not null default 'micro',
  vat_on_debit boolean not null default false,
  seller_snapshot jsonb not null default '{}'::jsonb,
  lines jsonb not null default '[]'::jsonb,
  ht_cents integer not null default 0,
  vat_cents integer not null default 0,
  ttc_cents integer not null default 0,
  deposit_cents integer not null default 0,
  due_on date,
  issued_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint billing_documents_kind check (kind in ('invoice', 'credit_note')),
  constraint billing_documents_status check (status in ('draft', 'issued')),
  constraint billing_documents_regime check (vat_regime in ('micro', 'standard')),
  constraint billing_documents_nature check (operation_nature in ('Prestation de services', 'Livraison de biens', 'Mixte')),
  constraint billing_documents_siren check (client_siren = '' or client_siren ~ '^[0-9]{9}$'),
  constraint billing_documents_amounts check (ht_cents >= 0 and vat_cents >= 0 and ttc_cents >= 0 and deposit_cents >= 0),
  constraint billing_documents_credit_ref check (
    (kind = 'invoice' and source_id is null)
    or (kind = 'credit_note' and source_id is not null)
  ),
  constraint billing_documents_issued_shape check (
    status = 'draft'
    or (seq is not null and number_label is not null and issued_at is not null)
  ),
  constraint billing_documents_credit_due check (
    kind = 'invoice' or due_on is null
  )
);

create unique index if not exists billing_documents_number_uidx
  on public.billing_documents (vendor_id, number_label)
  where number_label is not null;

create unique index if not exists billing_documents_seq_uidx
  on public.billing_documents (vendor_id, fiscal_year, kind, seq)
  where seq is not null;

create index if not exists billing_documents_wedding_idx
  on public.billing_documents (wedding_id, created_at);

create or replace function public.allocate_billing_number()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  n integer;
  prefix text;
begin
  if new.status is distinct from 'issued' or new.seq is not null then
    return new;
  end if;
  insert into public.billing_sequences (vendor_id, fiscal_year, kind, last_seq)
  values (new.vendor_id, new.fiscal_year, new.kind, 1)
  on conflict (vendor_id, fiscal_year, kind) do update
    set last_seq = public.billing_sequences.last_seq + 1
  returning last_seq into n;
  prefix := case when new.kind = 'credit_note' then 'AV' else 'FA' end;
  new.seq := n;
  new.number_label := prefix || '-' || new.fiscal_year::text || '-' || lpad(n::text, 4, '0');
  new.issued_at := coalesce(new.issued_at, now());
  return new;
end;
$$;

drop trigger if exists billing_documents_allocate_number on public.billing_documents;
create trigger billing_documents_allocate_number
  before insert or update on public.billing_documents
  for each row execute function public.allocate_billing_number();

create or replace function public.lock_issued_billing_document()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if tg_op = 'DELETE' then
    if old.status = 'issued' then
      raise exception 'Pièce déjà émise';
    end if;
    return old;
  end if;
  if old.status = 'issued' then
    raise exception 'Pièce déjà émise';
  end if;
  if new.kind = 'credit_note' and new.source_id is not null then
    if exists (
      select 1
      from public.billing_documents source
      where source.id = new.source_id
        and (
          source.vendor_id is distinct from new.vendor_id
          or source.kind is distinct from 'invoice'
          or source.status is distinct from 'issued'
          or source.vat_regime is distinct from new.vat_regime
          or source.client_siren is distinct from new.client_siren
          or source.operation_nature is distinct from new.operation_nature
          or source.lines is distinct from new.lines
          or source.vat_on_debit is distinct from new.vat_on_debit
        )
    ) then
      raise exception 'L''avoir doit reprendre la facture d''origine';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists billing_documents_lock on public.billing_documents;
create trigger billing_documents_lock
  before update or delete on public.billing_documents
  for each row execute function public.lock_issued_billing_document();

create or replace function public.guard_billing_credit_insert()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.kind = 'credit_note' then
    if not exists (
      select 1
      from public.billing_documents source
      where source.id = new.source_id
        and source.vendor_id = new.vendor_id
        and source.kind = 'invoice'
        and source.status = 'issued'
        and source.vat_regime = new.vat_regime
        and source.client_siren = new.client_siren
        and source.operation_nature = new.operation_nature
        and source.lines = new.lines
        and source.vat_on_debit = new.vat_on_debit
    ) then
      raise exception 'L''avoir doit reprendre la facture d''origine';
    end if;
    new.due_on := null;
  end if;
  return new;
end;
$$;

drop trigger if exists billing_documents_credit_insert on public.billing_documents;
create trigger billing_documents_credit_insert
  before insert on public.billing_documents
  for each row execute function public.guard_billing_credit_insert();

alter table public.billing_sequences enable row level security;
alter table public.billing_documents enable row level security;

revoke all on table public.billing_sequences from public, anon;
revoke all on table public.billing_documents from public, anon;
grant select on table public.billing_sequences to authenticated;
grant select, insert, update, delete on table public.billing_documents to authenticated;

drop policy if exists billing_sequences_select on public.billing_sequences;
create policy billing_sequences_select on public.billing_sequences
  for select to authenticated
  using (public.owns_vendor(vendor_id));

drop policy if exists billing_documents_select on public.billing_documents;
create policy billing_documents_select on public.billing_documents
  for select to authenticated
  using (public.owns_vendor(vendor_id) or public.is_wedding_couple(wedding_id));

drop policy if exists billing_documents_insert on public.billing_documents;
create policy billing_documents_insert on public.billing_documents
  for insert to authenticated
  with check (public.owns_vendor(vendor_id) and public.is_wedding_vendor(wedding_id));

drop policy if exists billing_documents_update on public.billing_documents;
create policy billing_documents_update on public.billing_documents
  for update to authenticated
  using (public.owns_vendor(vendor_id) and status = 'draft')
  with check (public.owns_vendor(vendor_id) and public.is_wedding_vendor(wedding_id));

drop policy if exists billing_documents_delete on public.billing_documents;
create policy billing_documents_delete on public.billing_documents
  for delete to authenticated
  using (public.owns_vendor(vendor_id) and status = 'draft');

revoke all on function public.allocate_billing_number() from public, anon;
revoke all on function public.lock_issued_billing_document() from public, anon;
revoke all on function public.guard_billing_credit_insert() from public, anon;
grant execute on function public.allocate_billing_number() to authenticated;
grant execute on function public.lock_issued_billing_document() to authenticated;
grant execute on function public.guard_billing_credit_insert() to authenticated;
