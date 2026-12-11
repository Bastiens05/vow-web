-- Appliquée en production avec l'accord de Bastien, version 20261130215143.
-- Réponses toutes prêtes du prestataire. Sans cette table, l'app garde les réponses du métier.

create table if not exists public.vendor_quick_replies (
  id uuid primary key default gen_random_uuid(),
  vendor_id uuid not null references public.vendor_profiles (id) on delete cascade,
  body text not null,
  position integer not null,
  created_at timestamptz not null default now(),
  constraint vendor_quick_replies_body check (char_length(btrim(body)) between 1 and 180),
  constraint vendor_quick_replies_position check (position between 0 and 4),
  constraint vendor_quick_replies_slot unique (vendor_id, position)
);

create index if not exists vendor_quick_replies_vendor_idx
  on public.vendor_quick_replies (vendor_id, position);

alter table public.vendor_quick_replies enable row level security;

revoke all on table public.vendor_quick_replies from public, anon;
grant select, insert, update, delete on table public.vendor_quick_replies to authenticated;

drop policy if exists vendor_quick_replies_owner on public.vendor_quick_replies;
create policy vendor_quick_replies_owner on public.vendor_quick_replies
  for all to authenticated
  using (vendor_id in (select id from public.vendor_profiles where user_id = auth.uid()))
  with check (vendor_id in (select id from public.vendor_profiles where user_id = auth.uid()));
