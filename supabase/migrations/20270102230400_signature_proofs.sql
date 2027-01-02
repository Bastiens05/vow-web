-- Dossier de preuve de signature, rétractation et conservation du PDF signé.
-- Fichier de migration seulement : ne pas appliquer depuis cette PR.

alter table public.contract_signers add column if not exists withdrawal_waiver boolean not null default false;
alter table public.wedding_contracts add column if not exists proof_id uuid;
alter table public.wedding_contracts drop constraint if exists wedding_contracts_body;
alter table public.wedding_contracts
  add constraint wedding_contracts_body check (char_length(body) <= 40000);
alter table public.vendor_contract_templates drop constraint if exists vendor_contract_templates_body;
alter table public.vendor_contract_templates
  add constraint vendor_contract_templates_body check (char_length(body) <= 40000);

create table if not exists public.signature_proofs (
  id uuid primary key default gen_random_uuid(),
  contract_id uuid not null unique references public.wedding_contracts (id) on delete cascade,
  wedding_id uuid not null references public.weddings (id) on delete cascade,
  vendor_id uuid not null references public.vendor_profiles (id) on delete cascade,
  method text not null,
  pdf_sha256 text not null,
  signed_pdf_path text not null,
  audit_trail jsonb not null default '{}'::jsonb,
  withdrawal_waiver boolean not null default false,
  events jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  constraint signature_proofs_method check (method in ('docuseal', 'integrated')),
  constraint signature_proofs_hash check (pdf_sha256 ~ '^[0-9a-f]{64}$')
);

create index if not exists signature_proofs_wedding_idx on public.signature_proofs (wedding_id);

alter table public.signature_proofs enable row level security;

grant select on public.signature_proofs to authenticated;
grant select, insert, update, delete on public.signature_proofs to service_role;

drop policy if exists signature_proofs_select on public.signature_proofs;
create policy signature_proofs_select on public.signature_proofs
  for select to authenticated
  using (public.owns_vendor(vendor_id) or public.is_wedding_couple(wedding_id));

-- Conserve toutes les valeurs déjà autorisées en production, et ajoute seulement les nouvelles.
-- wedding_notifications_kind en production : shift, alert, reminder, message.
-- notification_preferences_event en production : quote_sent, quote_accepted, quote_refused,
-- new_message, document_requested, document_submitted, invitation_accepted, gallery_available,
-- trial, billing, beta_feedback.
alter table public.wedding_notifications drop constraint if exists wedding_notifications_kind;
alter table public.wedding_notifications
  add constraint wedding_notifications_kind
  check (kind in (
    'shift', 'alert', 'reminder', 'message',
    'quote_sent', 'quote_accepted', 'quote_refused',
    'contract_sent', 'contract_signed',
    'new_message', 'document_requested', 'document_submitted',
    'invitation_accepted', 'gallery_available', 'trial', 'billing',
    'beta_feedback'
  ));

alter table public.notification_preferences drop constraint if exists notification_preferences_event;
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
      'billing',
      'beta_feedback',
      'contract_sent',
      'contract_signed'
    )
  );

create or replace function public.record_contract_signature(
  p_contract_id uuid,
  p_name text,
  p_ip text,
  p_user_agent text,
  p_withdrawal_waiver boolean default false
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
        signer_user_agent = left(coalesce(p_user_agent, ''), 300),
        withdrawal_waiver = coalesce(p_withdrawal_waiver, false)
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

revoke all on function public.record_contract_signature(uuid, text, text, text) from public, anon, authenticated;
revoke all on function public.record_contract_signature(uuid, text, text, text, boolean) from public, anon;
grant execute on function public.record_contract_signature(uuid, text, text, text, boolean) to authenticated;

do $$
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'signature_proofs'
  ) then
    drop policy if exists signature_proofs_readonly_insert on public.signature_proofs;
    drop policy if exists signature_proofs_readonly_update on public.signature_proofs;
    drop policy if exists signature_proofs_readonly_delete on public.signature_proofs;
    create policy signature_proofs_readonly_insert on public.signature_proofs
      as restrictive for insert to authenticated with check (public.vendor_writes_allowed());
    create policy signature_proofs_readonly_update on public.signature_proofs
      as restrictive for update to authenticated
      using (public.vendor_writes_allowed()) with check (public.vendor_writes_allowed());
    create policy signature_proofs_readonly_delete on public.signature_proofs
      as restrictive for delete to authenticated using (public.vendor_writes_allowed());
  end if;
end;
$$;
