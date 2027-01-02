-- Programme testeurs externes : invitations personnelles, accès Studio 90 jours,
-- retours in-app. Plafond dur : 20 places. Une invitation révoquée non utilisée
-- ou expirée non utilisée libère sa place.
-- Fichier de migration seulement : ne pas appliquer depuis cette PR.
-- Réversible : voir supabase/rollbacks/20270102190000_beta_tester_program.sql

insert into public.comp_plan_emails (email, plan) values ('arganne.photos@gmail.com','studio') on conflict (email) do update set plan = excluded.plan;

update public.vendor_billing b
set updated_at = now()
from public.vendor_profiles v
join public.profiles p on p.id = v.user_id
where b.vendor_id = v.id
  and lower(p.email) = 'arganne.photos@gmail.com';

alter table public.vendor_billing
  add column if not exists beta_tester boolean not null default false,
  add column if not exists beta_tester_started_at timestamptz;

alter table public.profiles
  add column if not exists beta_tester boolean not null default false;

create table if not exists public.beta_tester_settings (
  id integer primary key default 1,
  place_limit integer not null default 20,
  free_days integer not null default 90,
  invite_days integer not null default 30,
  constraint beta_tester_settings_singleton check (id = 1),
  constraint beta_tester_settings_place_limit check (place_limit = 20),
  constraint beta_tester_settings_free_days check (free_days between 1 and 365),
  constraint beta_tester_settings_invite_days check (invite_days between 1 and 90)
);

insert into public.beta_tester_settings (id) values (1)
on conflict (id) do nothing;

create table if not exists public.beta_tester_invites (
  id uuid primary key default gen_random_uuid(),
  token text not null unique,
  display_name text not null default '',
  email text,
  trade text not null default 'photographer',
  note text not null default '',
  lifetime_studio boolean not null default false,
  status text not null default 'created',
  invited_by uuid references public.profiles (id) on delete set null,
  user_id uuid references public.profiles (id) on delete set null,
  vendor_id uuid references public.vendor_profiles (id) on delete set null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  used_at timestamptz,
  revoked_at timestamptz,
  constraint beta_tester_invites_status check (status in ('created', 'used', 'revoked')),
  constraint beta_tester_invites_name_len check (char_length(display_name) <= 80),
  constraint beta_tester_invites_note_len check (char_length(note) <= 500),
  constraint beta_tester_invites_email_format check (
    email is null or (email = lower(email) and position('@' in email) > 1)
  ),
  constraint beta_tester_invites_token_len check (char_length(token) >= 32)
);

create index if not exists beta_tester_invites_status_idx
  on public.beta_tester_invites (status, expires_at);

create table if not exists public.beta_tester_acceptances (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  document text not null,
  version text not null,
  accepted_at timestamptz not null default now(),
  constraint beta_tester_acceptances_document check (document in ('charte', 'dpa', 'cgu', 'cgv')),
  constraint beta_tester_acceptances_unique unique (user_id, document, version)
);

create table if not exists public.beta_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  body text not null,
  category text not null,
  page_url text not null default '',
  viewport text not null default '',
  screenshot_path text,
  status text not null default 'nouveau',
  created_at timestamptz not null default now(),
  treated_at timestamptz,
  constraint beta_feedback_body_len check (char_length(body) between 1 and 4000),
  constraint beta_feedback_category check (category in ('bug', 'idee', 'design', 'autre')),
  constraint beta_feedback_status check (status in ('nouveau', 'traite')),
  constraint beta_feedback_url_len check (char_length(page_url) <= 2000),
  constraint beta_feedback_viewport_len check (char_length(viewport) <= 40)
);

create index if not exists beta_feedback_user_idx on public.beta_feedback (user_id, created_at desc);
create index if not exists beta_feedback_status_idx on public.beta_feedback (status, created_at desc);

create table if not exists public.beta_feedback_notices (
  id uuid primary key default gen_random_uuid(),
  feedback_id uuid not null references public.beta_feedback (id) on delete cascade,
  body text not null,
  href text not null default '/admin/avis',
  created_at timestamptz not null default now(),
  constraint beta_feedback_notices_body_len check (char_length(body) between 1 and 500),
  constraint beta_feedback_notices_href check (href = '/admin/avis')
);

create table if not exists public.beta_feedback_notice_reads (
  notice_id uuid not null references public.beta_feedback_notices (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  read_at timestamptz not null default now(),
  primary key (notice_id, user_id)
);

alter table public.beta_tester_settings enable row level security;
alter table public.beta_tester_invites enable row level security;
alter table public.beta_tester_acceptances enable row level security;
alter table public.beta_feedback enable row level security;
alter table public.beta_feedback_notices enable row level security;
alter table public.beta_feedback_notice_reads enable row level security;

revoke all on table public.beta_tester_settings from public, anon;
revoke all on table public.beta_tester_invites from public, anon;
revoke all on table public.beta_tester_acceptances from public, anon;
revoke all on table public.beta_feedback from public, anon;
revoke all on table public.beta_feedback_notices from public, anon;
revoke all on table public.beta_feedback_notice_reads from public, anon;

grant select on table public.beta_tester_settings to authenticated;
grant select on table public.beta_tester_invites to authenticated;
grant select on table public.beta_tester_acceptances to authenticated;
grant select, insert on table public.beta_feedback to authenticated;
grant select on table public.beta_feedback_notices to authenticated;
grant select on table public.beta_feedback_notice_reads to authenticated;

create policy beta_tester_settings_admin on public.beta_tester_settings
  for select to authenticated
  using (public.is_admin());

create policy beta_tester_invites_admin on public.beta_tester_invites
  for select to authenticated
  using (public.is_admin());

create policy beta_tester_acceptances_own on public.beta_tester_acceptances
  for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());

create policy beta_feedback_select on public.beta_feedback
  for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());

create policy beta_feedback_insert on public.beta_feedback
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and (
      public.is_admin()
      or exists (
        select 1 from public.profiles p
        where p.id = (select auth.uid()) and p.beta_tester
      )
    )
  );

create policy beta_feedback_notices_admin on public.beta_feedback_notices
  for select to authenticated
  using (public.is_admin());

create policy beta_feedback_notice_reads_admin on public.beta_feedback_notice_reads
  for select to authenticated
  using (user_id = (select auth.uid()) and public.is_admin());

-- Places fondateurs déjà payées + places encore réservées aux testeurs non convertis.
create or replace function public.founder_offer_taken()
returns integer
language sql
stable
security definer
set search_path = public
as $$
  select (
    select count(*)::integer
    from public.vendor_billing
    where status = 'active'
      and coalesce(comped, false) = false
  ) + (
    select count(*)::integer
    from public.beta_tester_invites i
    left join public.vendor_billing b on b.vendor_id = i.vendor_id
    where coalesce(i.lifetime_studio, false) = false
      and (
        i.status = 'used'
        or (i.status = 'created' and i.expires_at > now())
      )
      and (
        b.vendor_id is null
        or b.status is distinct from 'active'
        or coalesce(b.comped, false) = true
      )
  );
$$;

create or replace function public.beta_tester_places_taken()
returns integer
language sql
stable
security definer
set search_path = public
as $$
  select count(*)::integer
  from public.beta_tester_invites i
  where coalesce(i.lifetime_studio, false) = false
    and (
      i.status = 'used'
      or (i.status = 'created' and i.expires_at > now())
    );
$$;

create or replace function public.lookup_beta_tester_invite(p_token text)
returns table (
  display_name text,
  email text,
  trade text,
  reason text,
  lifetime_studio boolean
)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  rec public.beta_tester_invites%rowtype;
begin
  select * into rec from public.beta_tester_invites where token = p_token;
  if rec.id is null then
    return query select ''::text, null::text, 'photographer'::text, 'invalid'::text, false;
    return;
  end if;
  if rec.status = 'revoked' then
    return query select rec.display_name, rec.email, rec.trade, 'revoked'::text, rec.lifetime_studio;
    return;
  end if;
  if rec.status = 'used' then
    return query select rec.display_name, rec.email, rec.trade, 'used'::text, rec.lifetime_studio;
    return;
  end if;
  if rec.expires_at <= now() then
    return query select rec.display_name, rec.email, rec.trade, 'expired'::text, rec.lifetime_studio;
    return;
  end if;
  return query select rec.display_name, rec.email, rec.trade, 'ok'::text, rec.lifetime_studio;
end;
$$;

create or replace function public.create_beta_tester_invite(
  p_name text,
  p_email text,
  p_trade text,
  p_note text,
  p_lifetime boolean default false
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  invite_id uuid;
  invite_token text;
  taken integer;
  limit_places integer;
  invite_days integer;
  clean_email text := nullif(lower(btrim(coalesce(p_email, ''))), '');
begin
  if uid is null or not public.is_admin() then
    raise exception 'Réservé aux administrateurs';
  end if;
  select place_limit, invite_days into limit_places, invite_days
  from public.beta_tester_settings where id = 1;
  if coalesce(p_lifetime, false) then
    if exists (
      select 1 from public.beta_tester_invites
      where lifetime_studio
        and (
          status = 'used'
          or (status = 'created' and expires_at > now())
        )
    ) then
      raise exception 'L''accès Studio offert à vie est déjà attribué';
    end if;
  else
    taken := public.beta_tester_places_taken();
    if taken >= coalesce(limit_places, 20) then
      raise exception 'Les 20 places testeurs sont prises';
    end if;
  end if;
  if clean_email is not null and position('@' in clean_email) <= 1 then
    raise exception 'Indiquez un e-mail valide';
  end if;
  invite_token := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  insert into public.beta_tester_invites (
    token, display_name, email, trade, note, lifetime_studio, invited_by, expires_at
  )
  values (
    invite_token,
    left(btrim(coalesce(p_name, '')), 80),
    clean_email,
    coalesce(nullif(btrim(p_trade), ''), 'photographer'),
    left(btrim(coalesce(p_note, '')), 500),
    coalesce(p_lifetime, false),
    uid,
    now() + make_interval(days => coalesce(invite_days, 30))
  )
  returning id into invite_id;
  return invite_id;
end;
$$;

create or replace function public.revoke_beta_tester_invite(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Réservé aux administrateurs';
  end if;
  update public.beta_tester_invites
    set status = 'revoked', revoked_at = now()
    where id = p_id and status = 'created';
end;
$$;

create or replace function public.accept_beta_tester_invite(
  p_token text,
  p_charte boolean,
  p_dpa boolean,
  p_cgu boolean,
  p_cgv boolean
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  rec public.beta_tester_invites%rowtype;
  vid uuid;
  free_days integer;
  until_at timestamptz;
  account_email text;
begin
  if uid is null then
    raise exception 'Authentification requise';
  end if;
  if not coalesce(p_charte, false) or not coalesce(p_dpa, false) then
    raise exception 'Pour activer votre accès testeur, acceptez la charte du programme testeurs et l''accord de traitement des données.';
  end if;
  select * into rec
  from public.beta_tester_invites
  where token = p_token
  for update;
  if rec.id is null then
    raise exception 'Ce lien d''invitation n''est pas valide.';
  end if;
  if rec.status = 'revoked' then
    raise exception 'Ce lien d''invitation a été révoqué.';
  end if;
  if rec.status = 'used' then
    raise exception 'Ce lien d''invitation a déjà été utilisé.';
  end if;
  if rec.expires_at <= now() then
    raise exception 'Ce lien d''invitation a expiré.';
  end if;
  select lower(email) into account_email from public.profiles where id = uid;
  if rec.email is not null and rec.email is distinct from account_email then
    raise exception 'Cette invitation est destinée à une autre adresse.';
  end if;
  select free_days into free_days from public.beta_tester_settings where id = 1;
  until_at := now() + make_interval(days => coalesce(free_days, 90));
  update public.beta_tester_invites
    set status = 'used', used_at = now(), user_id = uid
    where id = rec.id and status = 'created';
  if not found then
    raise exception 'Ce lien d''invitation a déjà été utilisé.';
  end if;
  update public.profiles set beta_tester = true where id = uid;
  select id into vid from public.vendor_profiles where user_id = uid;
  if vid is not null then
    update public.beta_tester_invites set vendor_id = vid where id = rec.id;
    if coalesce(rec.lifetime_studio, false) then
      update public.vendor_billing
        set plan = 'studio',
            status = 'active',
            tester_until = null,
            free_until = null,
            discount_percent = null,
            comped = true,
            beta_tester = true,
            beta_tester_started_at = now()
        where vendor_id = vid;
    else
      update public.vendor_billing
        set plan = 'studio',
            status = 'tester',
            tester_until = until_at,
            free_until = until_at,
            discount_percent = null,
            comped = false,
            beta_tester = true,
            beta_tester_started_at = now()
        where vendor_id = vid;
    end if;
  end if;
  insert into public.beta_tester_acceptances (user_id, document, version)
  values
    (uid, 'charte', 'testeurs-2027-01-02'),
    (uid, 'dpa', '2027-01-01'),
    (uid, 'cgu', '2027-01-01'),
    (uid, 'cgv', '2027-01-01')
  on conflict (user_id, document, version) do nothing;
end;
$$;

create or replace function public.beta_tester_accepted()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.beta_tester_acceptances
    where user_id = auth.uid() and document = 'charte' and version = 'testeurs-2027-01-02'
  ) and exists (
    select 1 from public.beta_tester_acceptances
    where user_id = auth.uid() and document = 'dpa'
  );
$$;

create or replace function public.guard_beta_tester_couple_data()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  flagged boolean;
begin
  if uid is null then
    return new;
  end if;
  select beta_tester into flagged from public.profiles where id = uid;
  if coalesce(flagged, false) and not public.beta_tester_accepted() then
    raise exception 'Acceptez la charte du programme testeurs et l''accord de traitement des données avant de saisir les données d''un couple.';
  end if;
  return new;
end;
$$;

drop trigger if exists weddings_guard_beta_tester on public.weddings;
create trigger weddings_guard_beta_tester
  before insert on public.weddings
  for each row execute function public.guard_beta_tester_couple_data();

create or replace function public.submit_beta_feedback(
  p_body text,
  p_category text,
  p_page_url text,
  p_viewport text,
  p_screenshot_path text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  flagged boolean;
  feedback_id uuid;
  notice text;
begin
  if uid is null then
    raise exception 'Authentification requise';
  end if;
  select beta_tester into flagged from public.profiles where id = uid;
  if not public.is_admin() and not coalesce(flagged, false) then
    raise exception 'Réservé aux testeurs';
  end if;
  if p_category is null or p_category not in ('bug', 'idee', 'design', 'autre') then
    raise exception 'Choisissez une catégorie';
  end if;
  if p_body is null or char_length(btrim(p_body)) < 1 then
    raise exception 'Écrivez votre avis';
  end if;
  insert into public.beta_feedback (user_id, body, category, page_url, viewport, screenshot_path)
  values (
    uid,
    left(btrim(p_body), 4000),
    p_category,
    left(coalesce(p_page_url, ''), 2000),
    left(coalesce(p_viewport, ''), 40),
    nullif(btrim(coalesce(p_screenshot_path, '')), '')
  )
  returning id into feedback_id;
  notice := left('Nouvel avis testeur · ' || p_category, 500);
  insert into public.beta_feedback_notices (feedback_id, body) values (feedback_id, notice);
  return feedback_id;
end;
$$;

create or replace function public.mark_beta_feedback_treated(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Réservé aux administrateurs';
  end if;
  update public.beta_feedback
    set status = 'traite', treated_at = now()
    where id = p_id;
end;
$$;

create or replace function public.mark_beta_feedback_notices_seen()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null or not public.is_admin() then
    return;
  end if;
  insert into public.beta_feedback_notice_reads (notice_id, user_id)
  select n.id, uid
  from public.beta_feedback_notices n
  where not exists (
    select 1 from public.beta_feedback_notice_reads r
    where r.notice_id = n.id and r.user_id = uid
  );
end;
$$;

create or replace function public.vendor_writes_allowed()
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  role_name text;
  vendor uuid;
  bill public.vendor_billing%rowtype;
begin
  if uid is null then
    return false;
  end if;
  if exists (select 1 from public.admins where user_id = uid) then
    return true;
  end if;
  select role into role_name from public.profiles where id = uid;
  if role_name is distinct from 'vendor' then
    return true;
  end if;
  select id into vendor from public.vendor_profiles where user_id = uid;
  if vendor is null then
    return true;
  end if;
  select * into bill from public.vendor_billing where vendor_id = vendor;
  if bill.vendor_id is null then
    return true;
  end if;
  if bill.trial_started_at is null and coalesce(bill.beta_tester, false) = false then
    return true;
  end if;
  if bill.status = 'active' then
    return true;
  end if;
  if bill.status = 'tester' and (bill.tester_until is null or bill.tester_until > now()) then
    return true;
  end if;
  if bill.status = 'trialing' and bill.trial_ends_at > now() then
    return true;
  end if;
  return false;
end;
$$;

alter table public.notification_preferences
  drop constraint if exists notification_preferences_event;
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
      'beta_feedback'
    )
  );

insert into storage.buckets (id, name, public)
values ('beta-feedback', 'beta-feedback', false)
on conflict (id) do update set public = false;

do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'storage' and table_name = 'buckets' and column_name = 'file_size_limit'
  ) then
    update storage.buckets set file_size_limit = 5242880 where id = 'beta-feedback';
  end if;
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'storage' and table_name = 'buckets' and column_name = 'allowed_mime_types'
  ) then
    update storage.buckets
      set allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp']
      where id = 'beta-feedback';
  end if;
end $$;

drop policy if exists beta_feedback_storage_insert on storage.objects;
create policy beta_feedback_storage_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'beta-feedback'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists beta_feedback_storage_select on storage.objects;
create policy beta_feedback_storage_select on storage.objects
  for select to authenticated
  using (
    bucket_id = 'beta-feedback'
    and (
      public.is_admin()
      or (storage.foldername(name))[1] = (select auth.uid())::text
    )
  );

revoke all on function public.founder_offer_taken() from public;
grant execute on function public.founder_offer_taken() to anon, authenticated;
revoke all on function public.beta_tester_places_taken() from public, anon;
grant execute on function public.beta_tester_places_taken() to authenticated;
revoke all on function public.lookup_beta_tester_invite(text) from public;
grant execute on function public.lookup_beta_tester_invite(text) to anon, authenticated;
revoke all on function public.create_beta_tester_invite(text, text, text, text, boolean) from public, anon;
grant execute on function public.create_beta_tester_invite(text, text, text, text, boolean) to authenticated;
revoke all on function public.revoke_beta_tester_invite(uuid) from public, anon;
grant execute on function public.revoke_beta_tester_invite(uuid) to authenticated;
revoke all on function public.accept_beta_tester_invite(text, boolean, boolean, boolean, boolean) from public, anon;
grant execute on function public.accept_beta_tester_invite(text, boolean, boolean, boolean, boolean) to authenticated;
revoke all on function public.beta_tester_accepted() from public, anon;
grant execute on function public.beta_tester_accepted() to authenticated;
revoke all on function public.guard_beta_tester_couple_data() from public, anon, authenticated;
revoke all on function public.submit_beta_feedback(text, text, text, text, text) from public, anon;
grant execute on function public.submit_beta_feedback(text, text, text, text, text) to authenticated;
revoke all on function public.mark_beta_feedback_treated(uuid) from public, anon;
grant execute on function public.mark_beta_feedback_treated(uuid) to authenticated;
revoke all on function public.mark_beta_feedback_notices_seen() from public, anon;
grant execute on function public.mark_beta_feedback_notices_seen() to authenticated;

alter table public.beta_feedback_notices replica identity full;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'beta_feedback_notices'
    ) then
      alter publication supabase_realtime add table public.beta_feedback_notices;
    end if;
  end if;
end $$;
