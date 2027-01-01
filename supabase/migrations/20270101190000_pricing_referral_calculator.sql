-- Tarifs, parrainage, essai Pro 14 jours et calculateur « Mon vrai prix ».
-- Idempotent. Non appliqué : ne pas exécuter sur la base partagée sans accord.

-- Essai Pro de 14 jours, sans carte. Les comptes déjà en essai gardent leur date de fin.
create or replace function public.start_vendor_trial()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.vendor_billing (vendor_id, status, trial_ends_at, plan)
  values (new.id, 'trialing', now() + interval '14 days', 'pro')
  on conflict (vendor_id) do nothing;
  return new;
end;
$$;

update public.vendor_billing
set plan = 'pro'
where status = 'trialing'
  and plan = 'essentiel'
  and trial_ends_at > now()
  and coalesce(comped, false) = false
  and tester_until is null;

-- Code de parrainage stable par prestataire.
create table if not exists public.vendor_referral_codes (
  vendor_id uuid primary key references public.vendor_profiles (id) on delete cascade,
  code text not null unique,
  created_at timestamptz not null default now(),
  constraint vendor_referral_codes_code check (code ~ '^[A-Z0-9]{6,12}$')
);

alter table public.vendor_referral_codes enable row level security;
grant select on public.vendor_referral_codes to authenticated;

drop policy if exists vendor_referral_codes_owner on public.vendor_referral_codes;
create policy vendor_referral_codes_owner on public.vendor_referral_codes
  for select to authenticated
  using (public.owns_vendor(vendor_id));

-- Un filleul, un parrain. Le mois offert n'est dû qu'après un abonnement payant.
create table if not exists public.vendor_referrals (
  referred_vendor_id uuid primary key references public.vendor_profiles (id) on delete cascade,
  referrer_vendor_id uuid not null references public.vendor_profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  subscribed_at timestamptz,
  credited_at timestamptz,
  credit_cents integer,
  stripe_credit_id text,
  constraint vendor_referrals_not_self check (referred_vendor_id <> referrer_vendor_id),
  constraint vendor_referrals_credit check (credit_cents is null or credit_cents > 0)
);

create index if not exists vendor_referrals_referrer_idx
  on public.vendor_referrals (referrer_vendor_id);

alter table public.vendor_referrals enable row level security;
grant select on public.vendor_referrals to authenticated;

drop policy if exists vendor_referrals_party on public.vendor_referrals;
create policy vendor_referrals_party on public.vendor_referrals
  for select to authenticated
  using (
    public.owns_vendor(referred_vendor_id)
    or public.owns_vendor(referrer_vendor_id)
  );

-- Crédit en attente si le parrain n'a pas encore de client Stripe.
alter table public.vendor_billing
  add column if not exists referral_credit_cents integer not null default 0;

-- Formule payante visée à l'inscription. L'essai reste Pro 14 jours.
alter table public.vendor_billing
  add column if not exists intended_plan text;

alter table public.vendor_billing
  drop constraint if exists vendor_billing_intended_plan;

alter table public.vendor_billing
  add constraint vendor_billing_intended_plan check (intended_plan is null or intended_plan in ('essentiel', 'pro', 'studio'));

-- Un fondateur qui résilie ne retrouve jamais la remise.
alter table public.vendor_billing
  add column if not exists founder_forfeited boolean not null default false;

alter table public.vendor_billing
  drop constraint if exists vendor_billing_referral_credit;

alter table public.vendor_billing
  add constraint vendor_billing_referral_credit check (referral_credit_cents >= 0);

-- Entrées du calculateur, une ligne par prestataire.
create table if not exists public.vendor_price_inputs (
  vendor_id uuid primary key references public.vendor_profiles (id) on delete cascade,
  desired_annual_net_cents integer not null default 0,
  social_charges_bps integer not null default 2140,
  annual_fixed_costs_cents integer not null default 0,
  weddings_per_year integer not null default 0,
  variable_album_cents integer not null default 0,
  variable_assistant_cents integer not null default 0,
  variable_lab_cents integer not null default 0,
  variable_packaging_cents integer not null default 0,
  variable_shipping_cents integer not null default 0,
  variable_travel_cents integer not null default 0,
  updated_at timestamptz not null default now(),
  constraint vendor_price_inputs_net check (desired_annual_net_cents >= 0),
  constraint vendor_price_inputs_charges check (social_charges_bps >= 0 and social_charges_bps < 10000),
  constraint vendor_price_inputs_fixed check (annual_fixed_costs_cents >= 0),
  constraint vendor_price_inputs_weddings check (weddings_per_year >= 0 and weddings_per_year <= 400),
  constraint vendor_price_inputs_album check (variable_album_cents >= 0),
  constraint vendor_price_inputs_assistant check (variable_assistant_cents >= 0),
  constraint vendor_price_inputs_lab check (variable_lab_cents >= 0),
  constraint vendor_price_inputs_packaging check (variable_packaging_cents >= 0),
  constraint vendor_price_inputs_shipping check (variable_shipping_cents >= 0),
  constraint vendor_price_inputs_travel check (variable_travel_cents >= 0)
);

alter table public.vendor_price_inputs enable row level security;
grant select, insert, update on public.vendor_price_inputs to authenticated;

drop policy if exists vendor_price_inputs_owner on public.vendor_price_inputs;
create policy vendor_price_inputs_owner on public.vendor_price_inputs
  for all to authenticated
  using (public.owns_vendor(vendor_id))
  with check (public.owns_vendor(vendor_id));

drop trigger if exists vendor_price_inputs_set_updated_at on public.vendor_price_inputs;
create trigger vendor_price_inputs_set_updated_at
  before update on public.vendor_price_inputs
  for each row execute function public.set_updated_at();

create or replace function public.ensure_vendor_referral_code()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  vid uuid;
  existing text;
  candidate text;
  attempt integer := 0;
begin
  if uid is null then
    raise exception 'Authentification requise';
  end if;
  select id into vid from public.vendor_profiles where user_id = uid;
  if vid is null then
    raise exception 'Réservé aux prestataires';
  end if;
  select code into existing from public.vendor_referral_codes where vendor_id = vid;
  if existing is not null then
    return existing;
  end if;
  loop
    attempt := attempt + 1;
    candidate := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
    begin
      insert into public.vendor_referral_codes (vendor_id, code) values (vid, candidate);
      return candidate;
    exception
      when unique_violation then
        if attempt >= 8 then
          raise exception 'Code de parrainage indisponible';
        end if;
    end;
  end loop;
end;
$$;

create or replace function public.lookup_referral_code(p_code text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.vendor_referral_codes
    where code = upper(btrim(coalesce(p_code, '')))
  );
$$;

create or replace function public.claim_referral_code(p_code text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  vid uuid;
  referrer uuid;
  clean text := upper(btrim(coalesce(p_code, '')));
begin
  if uid is null then
    raise exception 'Authentification requise';
  end if;
  select id into vid from public.vendor_profiles where user_id = uid;
  if vid is null then
    raise exception 'Réservé aux prestataires';
  end if;
  if clean !~ '^[A-Z0-9]{6,12}$' then
    raise exception 'Code inconnu';
  end if;
  select vendor_id into referrer from public.vendor_referral_codes where code = clean;
  if referrer is null then
    raise exception 'Code inconnu';
  end if;
  if referrer = vid then
    raise exception 'Vous ne pouvez pas utiliser votre propre code';
  end if;
  insert into public.vendor_referrals (referred_vendor_id, referrer_vendor_id)
  values (vid, referrer)
  on conflict (referred_vendor_id) do nothing;
  return 'ok';
end;
$$;

create or replace function public.set_intended_vendor_plan(p_plan text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  vid uuid;
begin
  if uid is null then
    raise exception 'Authentification requise';
  end if;
  if p_plan is null or p_plan not in ('essentiel', 'pro', 'studio') then
    raise exception 'Formule inconnue';
  end if;
  select id into vid from public.vendor_profiles where user_id = uid;
  if vid is null then
    raise exception 'Réservé aux prestataires';
  end if;
  update public.vendor_billing
    set intended_plan = p_plan
    where vendor_id = vid;
  if not found then
    raise exception 'Abonnement introuvable';
  end if;
  return p_plan;
end;
$$;

revoke all on function public.ensure_vendor_referral_code() from public, anon;
revoke all on function public.lookup_referral_code(text) from public;
revoke all on function public.claim_referral_code(text) from public, anon;
revoke all on function public.set_intended_vendor_plan(text) from public, anon;

grant execute on function public.ensure_vendor_referral_code() to authenticated;
grant execute on function public.lookup_referral_code(text) to anon, authenticated;
grant execute on function public.claim_referral_code(text) to authenticated;
grant execute on function public.set_intended_vendor_plan(text) to authenticated;
