-- Contrats prestataire : modèle, fusion, envoi, signatures.
-- Fichier de migration seulement : ne pas appliquer depuis cette PR.

create table if not exists public.vendor_contract_templates (
  vendor_id uuid primary key references public.vendor_profiles (id) on delete cascade,
  title text not null default 'Contrat de prestation',
  body text not null default '',
  updated_at timestamptz not null default now(),
  constraint vendor_contract_templates_title check (char_length(btrim(title)) between 2 and 160),
  constraint vendor_contract_templates_body check (char_length(body) <= 20000)
);

create table if not exists public.wedding_contracts (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references public.weddings (id) on delete cascade,
  vendor_id uuid not null references public.vendor_profiles (id) on delete cascade,
  quote_id uuid not null references public.quotes (id) on delete cascade,
  title text not null default 'Contrat de prestation',
  body text not null default '',
  status text not null default 'draft',
  document_id uuid references public.documents (id) on delete set null,
  signed_document_id uuid references public.documents (id) on delete set null,
  pdf_sha256 text not null default '',
  docuseal_submission_id text not null default '',
  payment_link text not null default '',
  sent_at timestamptz,
  signed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint wedding_contracts_status check (status in ('draft', 'sent', 'partial', 'signed', 'cancelled')),
  constraint wedding_contracts_title check (char_length(btrim(title)) between 2 and 160),
  constraint wedding_contracts_body check (char_length(body) <= 20000),
  constraint wedding_contracts_hash check (pdf_sha256 = '' or pdf_sha256 ~ '^[0-9a-f]{64}$'),
  unique (quote_id)
);

create table if not exists public.contract_signers (
  id uuid primary key default gen_random_uuid(),
  contract_id uuid not null references public.wedding_contracts (id) on delete cascade,
  wedding_id uuid not null references public.weddings (id) on delete cascade,
  user_id uuid references public.profiles (id) on delete set null,
  role text not null,
  display_name text not null default '',
  status text not null default 'pending',
  signer_name text not null default '',
  signed_at timestamptz,
  signer_ip text not null default '',
  signer_user_agent text not null default '',
  consent_at timestamptz,
  docuseal_submitter_id text not null default '',
  created_at timestamptz not null default now(),
  constraint contract_signers_role check (role in ('vendor', 'couple')),
  constraint contract_signers_status check (status in ('pending', 'signed')),
  unique (contract_id, user_id)
);

create index if not exists wedding_contracts_wedding_idx on public.wedding_contracts (wedding_id);
create index if not exists wedding_contracts_vendor_idx on public.wedding_contracts (vendor_id);
create index if not exists contract_signers_contract_idx on public.contract_signers (contract_id);

alter table public.vendor_contract_templates enable row level security;
alter table public.wedding_contracts enable row level security;
alter table public.contract_signers enable row level security;

grant select, insert, update, delete on public.vendor_contract_templates to authenticated;
grant select, insert, update, delete on public.wedding_contracts to authenticated;
grant select, insert, update on public.contract_signers to authenticated;
grant select, insert, update, delete on public.vendor_contract_templates to service_role;
grant select, insert, update, delete on public.wedding_contracts to service_role;
grant select, insert, update, delete on public.contract_signers to service_role;

drop policy if exists vendor_contract_templates_all on public.vendor_contract_templates;
create policy vendor_contract_templates_all on public.vendor_contract_templates
  for all to authenticated
  using (public.owns_vendor(vendor_id))
  with check (public.owns_vendor(vendor_id));

drop policy if exists wedding_contracts_select on public.wedding_contracts;
create policy wedding_contracts_select on public.wedding_contracts
  for select to authenticated
  using (
    public.owns_vendor(vendor_id)
    or (public.is_wedding_couple(wedding_id) and status <> 'draft')
  );

drop policy if exists wedding_contracts_write on public.wedding_contracts;
create policy wedding_contracts_write on public.wedding_contracts
  for all to authenticated
  using (public.owns_vendor(vendor_id))
  with check (public.owns_vendor(vendor_id) and public.is_wedding_vendor(wedding_id));

drop policy if exists contract_signers_select on public.contract_signers;
create policy contract_signers_select on public.contract_signers
  for select to authenticated
  using (
    public.is_wedding_member(wedding_id)
    or exists (
      select 1 from public.wedding_contracts c
      where c.id = contract_id and public.owns_vendor(c.vendor_id)
    )
  );

drop policy if exists contract_signers_vendor_write on public.contract_signers;
create policy contract_signers_vendor_write on public.contract_signers
  for all to authenticated
  using (
    exists (
      select 1 from public.wedding_contracts c
      where c.id = contract_id and public.owns_vendor(c.vendor_id)
    )
  )
  with check (
    exists (
      select 1 from public.wedding_contracts c
      where c.id = contract_id
        and public.owns_vendor(c.vendor_id)
        and public.is_wedding_vendor(c.wedding_id)
    )
  );

create or replace function public.record_contract_signature(
  p_contract_id uuid,
  p_name text,
  p_ip text,
  p_user_agent text
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  rec public.wedding_contracts%rowtype;
  signer public.contract_signers%rowtype;
  pending integer;
begin
  if uid is null then
    raise exception 'Authentification requise';
  end if;
  if char_length(btrim(coalesce(p_name, ''))) < 2 then
    raise exception 'Indiquez votre nom';
  end if;
  select * into rec from public.wedding_contracts where id = p_contract_id;
  if rec.id is null then
    raise exception 'Contrat introuvable';
  end if;
  if rec.status not in ('sent', 'partial') then
    raise exception 'Ce contrat n''attend plus de signature';
  end if;
  select * into signer
  from public.contract_signers
  where contract_id = rec.id and user_id = uid;
  if signer.id is null then
    raise exception 'Vous n''êtes pas signataire de ce contrat';
  end if;
  if signer.status = 'signed' then
    raise exception 'Vous avez déjà signé';
  end if;
  if signer.role = 'couple' and not public.is_wedding_couple(rec.wedding_id) then
    raise exception 'Seul le couple peut signer en tant que marié';
  end if;
  if signer.role = 'vendor' and not public.owns_vendor(rec.vendor_id) then
    raise exception 'Seul le prestataire peut signer en tant que prestataire';
  end if;

  update public.contract_signers
    set status = 'signed',
        signer_name = btrim(p_name),
        signed_at = now(),
        consent_at = now(),
        signer_ip = left(coalesce(p_ip, ''), 64),
        signer_user_agent = left(coalesce(p_user_agent, ''), 300)
    where id = signer.id;

  select count(*) into pending
  from public.contract_signers
  where contract_id = rec.id and status <> 'signed';

  if pending = 0 then
    update public.wedding_contracts
      set status = 'signed', signed_at = now(), updated_at = now()
      where id = rec.id;
    return 'signed';
  end if;

  update public.wedding_contracts
    set status = 'partial', updated_at = now()
    where id = rec.id;
  return 'partial';
end;
$$;

revoke all on function public.record_contract_signature(uuid, text, text, text) from public, anon;
grant execute on function public.record_contract_signature(uuid, text, text, text) to authenticated;
