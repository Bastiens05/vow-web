-- Pas appliquée. Bastien la relit avant la production.
-- Demandes laissées sur la dernière slide de la présentation.
-- Aucun e-mail n'est envoyé. Personne ne peut lire les lignes via l'API.

create table if not exists public.presentation_interest (
  id uuid primary key default gen_random_uuid(),
  kind text not null,
  trade text not null default '',
  email text not null,
  consent boolean not null default false,
  created_at timestamptz not null default now(),
  constraint presentation_interest_kind check (kind in ('vendor', 'couple')),
  constraint presentation_interest_email check (email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  constraint presentation_interest_consent check (consent),
  constraint presentation_interest_trade check (
    (kind = 'couple' and trade = '')
    or (kind = 'vendor' and char_length(btrim(trade)) between 2 and 80)
  )
);

alter table public.presentation_interest enable row level security;

revoke all on table public.presentation_interest from public, anon, authenticated;
grant insert on table public.presentation_interest to anon, authenticated;

drop policy if exists presentation_interest_insert on public.presentation_interest;
create policy presentation_interest_insert on public.presentation_interest
  for insert to anon, authenticated
  with check (
    consent
    and kind in ('vendor', 'couple')
    and email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
    and (
      (kind = 'couple' and trade = '')
      or (kind = 'vendor' and char_length(btrim(trade)) between 2 and 80)
    )
  );
