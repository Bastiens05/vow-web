-- Notifications, essai, agent IA, autorisations photos, repérage, médiateur.
-- Fichier de migration seulement : ne pas appliquer en production depuis cette PR.

alter table public.vendor_billing
  add column if not exists trial_started_at timestamptz;

-- Les comptes déjà créés restent sans trial_started_at : ils ne sont jamais purgés.
-- Seuls les nouveaux essais reçoivent cette date.

create or replace function public.start_vendor_trial()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.vendor_billing (vendor_id, status, trial_ends_at, trial_started_at, plan)
  values (new.id, 'trialing', now() + interval '14 days', now(), 'pro')
  on conflict (vendor_id) do nothing;
  return new;
end;
$$;

alter table public.profiles
  add column if not exists is_internal boolean not null default false;

alter table public.vendor_profiles
  add column if not exists is_internal boolean not null default false;

alter table public.vendor_activity drop constraint if exists vendor_activity_status;
alter table public.vendor_activity
  add constraint vendor_activity_status check (
    legal_status in (
      'auto_entreprise',
      'ei_reel',
      'eurl',
      'sasu',
      'sarl',
      'sas',
      'societe',
      'autre'
    )
  );

alter table public.weddings
  add column if not exists photo_publish_ok boolean not null default false;

alter table public.vendor_billing_identity
  add column if not exists mediator_name text not null default '',
  add column if not exists mediator_website text not null default '';

create table if not exists public.notification_preferences (
  user_id uuid not null references public.profiles (id) on delete cascade,
  event_type text not null,
  in_app boolean not null default true,
  email boolean not null default true,
  updated_at timestamptz not null default now(),
  primary key (user_id, event_type),
  constraint notification_preferences_event check (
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
      'billing'
    )
  )
);

create table if not exists public.notification_deliveries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  event_type text not null,
  event_key text not null,
  template_version text not null,
  channel text not null,
  status text not null,
  created_at timestamptz not null default now(),
  constraint notification_deliveries_channel check (channel in ('in_app', 'email')),
  constraint notification_deliveries_unique unique (user_id, event_type, event_key, channel)
);

create table if not exists public.vendor_ai_settings (
  vendor_id uuid primary key references public.vendor_profiles (id) on delete cascade,
  enabled boolean not null default false,
  updated_by uuid references public.profiles (id),
  updated_at timestamptz not null default now(),
  info_version text not null default 'ia-2027-01-01'
);

create table if not exists public.vendor_ai_settings_history (
  id uuid primary key default gen_random_uuid(),
  vendor_id uuid not null references public.vendor_profiles (id) on delete cascade,
  enabled boolean not null,
  updated_by uuid references public.profiles (id),
  info_version text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.photo_publication_choices (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references public.weddings (id) on delete cascade,
  vendor_id uuid not null references public.vendor_profiles (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  usage_site boolean not null default false,
  usage_social boolean not null default false,
  usage_ads boolean not null default false,
  none_publication boolean not null default false,
  details text not null default '',
  document_id uuid,
  text_version text not null default 'photos-2027-01-01',
  text_fingerprint text not null default '',
  withdrawn_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.photo_publication_exclusions (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references public.weddings (id) on delete cascade,
  photo_id text not null,
  reason text not null default '',
  guest_consent boolean not null default false,
  parental_consent boolean not null default false,
  proof_note text not null default '',
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now()
);

create table if not exists public.venue_scout_notes (
  wedding_id uuid primary key references public.weddings (id) on delete cascade,
  notes text not null default '',
  light_morning text not null default '',
  light_golden text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists public.admin_purge_log (
  id uuid primary key default gen_random_uuid(),
  vendor_id uuid,
  vendor_user_id uuid,
  email text,
  trial_started_at timestamptz,
  trial_ends_at timestamptz,
  photos_deleted integer not null default 0,
  detail text not null default '',
  created_at timestamptz not null default now()
);

alter table public.admin_purge_log enable row level security;

create policy admin_purge_log_admin on public.admin_purge_log
  for select to authenticated
  using (exists (select 1 from public.admins a where a.user_id = (select auth.uid())));

create table if not exists public.trial_lifecycle_sends (
  vendor_id uuid not null references public.vendor_profiles (id) on delete cascade,
  kind text not null,
  sent_at timestamptz not null default now(),
  primary key (vendor_id, kind),
  constraint trial_lifecycle_kind check (
    kind in ('trial_j3', 'trial_j1', 'trial_j0', 'purge_j7', 'purge_j1')
  )
);

alter table public.notification_preferences enable row level security;
alter table public.notification_deliveries enable row level security;
alter table public.vendor_ai_settings enable row level security;
alter table public.vendor_ai_settings_history enable row level security;
alter table public.photo_publication_choices enable row level security;
alter table public.photo_publication_exclusions enable row level security;
alter table public.venue_scout_notes enable row level security;
alter table public.trial_lifecycle_sends enable row level security;

grant select, insert, update, delete on public.notification_preferences to authenticated;
grant select on public.notification_deliveries to authenticated;
grant select, insert, update on public.vendor_ai_settings to authenticated;
grant select, insert on public.vendor_ai_settings_history to authenticated;
grant select, insert on public.photo_publication_choices to authenticated;
grant select, insert, update, delete on public.photo_publication_exclusions to authenticated;
grant select, insert, update on public.venue_scout_notes to authenticated;

create policy notification_preferences_own on public.notification_preferences
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy notification_deliveries_own on public.notification_deliveries
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy vendor_ai_settings_own on public.vendor_ai_settings
  for all to authenticated
  using (
    exists (
      select 1 from public.vendor_profiles vp
      where vp.id = vendor_id and vp.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.vendor_profiles vp
      where vp.id = vendor_id and vp.user_id = (select auth.uid())
    )
  );

create policy vendor_ai_settings_history_own on public.vendor_ai_settings_history
  for select to authenticated
  using (
    exists (
      select 1 from public.vendor_profiles vp
      where vp.id = vendor_id and vp.user_id = (select auth.uid())
    )
  );

create policy vendor_ai_settings_history_insert on public.vendor_ai_settings_history
  for insert to authenticated
  with check (
    exists (
      select 1 from public.vendor_profiles vp
      where vp.id = vendor_id and vp.user_id = (select auth.uid())
    )
  );

create policy photo_publication_choices_member on public.photo_publication_choices
  for select to authenticated
  using (
    exists (
      select 1 from public.wedding_members m
      where m.wedding_id = photo_publication_choices.wedding_id
        and m.user_id = (select auth.uid())
    )
  );

create policy photo_publication_choices_insert on public.photo_publication_choices
  for insert to authenticated
  with check ((select auth.uid()) = author_id);

create policy photo_publication_exclusions_vendor on public.photo_publication_exclusions
  for all to authenticated
  using (
    exists (
      select 1 from public.wedding_members m
      where m.wedding_id = photo_publication_exclusions.wedding_id
        and m.user_id = (select auth.uid())
        and m.member_role = 'vendor'
    )
  )
  with check (
    exists (
      select 1 from public.wedding_members m
      where m.wedding_id = photo_publication_exclusions.wedding_id
        and m.user_id = (select auth.uid())
        and m.member_role = 'vendor'
    )
  );

create policy venue_scout_notes_member on public.venue_scout_notes
  for all to authenticated
  using (
    exists (
      select 1 from public.wedding_members m
      where m.wedding_id = venue_scout_notes.wedding_id
        and m.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.wedding_members m
      where m.wedding_id = venue_scout_notes.wedding_id
        and m.user_id = (select auth.uid())
        and m.member_role = 'vendor'
    )
  );

create index if not exists quotes_wedding_status_idx on public.quotes (wedding_id, status);
create index if not exists invoices_wedding_status_idx on public.invoices (wedding_id, status);
create index if not exists messages_wedding_created_idx on public.messages (wedding_id, created_at desc);
create index if not exists wedding_members_user_idx on public.wedding_members (user_id);
create index if not exists wedding_notifications_recipient_idx on public.wedding_notifications (recipient_user_id, created_at desc);
create index if not exists leads_vendor_status_idx on public.leads (vendor_id, status);
create index if not exists weddings_created_by_idx on public.weddings (created_by);
create index if not exists photo_publication_choices_wedding_idx on public.photo_publication_choices (wedding_id, created_at desc);
