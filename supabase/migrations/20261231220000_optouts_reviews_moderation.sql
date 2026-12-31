-- RGPD : marketing_optouts n'est plus lisible ni modifiable par tout compte authentifié.
-- Avis : le prestataire signale, l'admin Ringlink décide. Un avis signalé reste visible.

-- ---------------------------------------------------------------------------
-- marketing_optouts
-- ---------------------------------------------------------------------------

alter table public.marketing_optouts
  add column if not exists user_id uuid references public.profiles (id) on delete set null;

update public.marketing_optouts
set email = lower(btrim(email))
where email <> lower(btrim(email));

update public.marketing_optouts o
set user_id = p.id
from public.profiles p
where o.user_id is null
  and lower(p.email) = o.email;

create index if not exists marketing_optouts_user_id on public.marketing_optouts (user_id);

drop policy if exists marketing_optouts_owner on public.marketing_optouts;
drop policy if exists marketing_optouts_select_own on public.marketing_optouts;
drop policy if exists marketing_optouts_delete_own on public.marketing_optouts;

revoke all on public.marketing_optouts from public, anon, authenticated;
grant select, delete on public.marketing_optouts to authenticated;
grant select, insert, update, delete on public.marketing_optouts to service_role;

create policy marketing_optouts_select_own on public.marketing_optouts
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or lower(email) = lower(coalesce((select auth.email()), ''))
  );

create policy marketing_optouts_delete_own on public.marketing_optouts
  for delete to authenticated
  using (
    user_id = (select auth.uid())
    or lower(email) = lower(coalesce((select auth.email()), ''))
  );

create or replace function public.record_marketing_optout(p_vendor_id uuid default null)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  mail text := lower(btrim(coalesce(auth.email(), '')));
begin
  if uid is null or mail = '' or position('@' in mail) < 2 then
    raise exception 'Connexion requise pour gérer une désinscription';
  end if;

  if p_vendor_id is null then
    insert into public.marketing_optouts (email, vendor_id, user_id)
    values (mail, null, uid)
    on conflict (email) where vendor_id is null do nothing;
  else
    insert into public.marketing_optouts (email, vendor_id, user_id)
    values (mail, p_vendor_id, uid)
    on conflict (email, vendor_id) where vendor_id is not null do nothing;
  end if;

  return true;
end;
$$;

create or replace function public.unsubscribe_marketing(p_token text, p_vendor_id uuid default null)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid;
  mail text;
begin
  if p_token is null or char_length(p_token) < 16 then
    return false;
  end if;

  select p.id, lower(btrim(p.email))
    into uid, mail
  from public.profiles p
  where p.email_token = p_token;

  if uid is null or mail is null or mail = '' then
    return false;
  end if;

  if p_vendor_id is null then
    insert into public.marketing_optouts (email, vendor_id, user_id)
    values (mail, null, uid)
    on conflict (email) where vendor_id is null do nothing;
  else
    insert into public.marketing_optouts (email, vendor_id, user_id)
    values (mail, p_vendor_id, uid)
    on conflict (email, vendor_id) where vendor_id is not null do nothing;
  end if;

  return true;
end;
$$;

create or replace function public.marketing_is_opted_out(p_email text, p_vendor_id uuid default null)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.marketing_optouts o
    where lower(o.email) = lower(btrim(coalesce(p_email, '')))
      and (o.vendor_id is null or o.vendor_id = p_vendor_id)
  );
$$;

revoke all on function public.record_marketing_optout(uuid) from public, anon;
grant execute on function public.record_marketing_optout(uuid) to authenticated;

revoke all on function public.unsubscribe_marketing(text, uuid) from public;
grant execute on function public.unsubscribe_marketing(text, uuid) to anon, authenticated;

revoke all on function public.marketing_is_opted_out(text, uuid) from public, anon, authenticated;
grant execute on function public.marketing_is_opted_out(text, uuid) to service_role;

-- ---------------------------------------------------------------------------
-- reviews
-- ---------------------------------------------------------------------------

alter table public.reviews
  add column if not exists flag_reason text,
  add column if not exists flag_comment text,
  add column if not exists flagged_at timestamptz,
  add column if not exists flagged_by uuid references public.profiles (id) on delete set null,
  add column if not exists decided_at timestamptz,
  add column if not exists decided_by uuid references public.profiles (id) on delete set null,
  add column if not exists admin_note text not null default '';

alter table public.reviews drop constraint if exists reviews_status;
alter table public.reviews
  add constraint reviews_status check (status in ('pending', 'published', 'flagged', 'rejected', 'hidden'));

alter table public.reviews drop constraint if exists reviews_flag_reason;
alter table public.reviews
  add constraint reviews_flag_reason check (
    flag_reason is null
    or flag_reason in ('abuse', 'personal_data', 'off_topic', 'suspected_fake')
  );

alter table public.reviews drop constraint if exists reviews_flag_comment_len;
alter table public.reviews
  add constraint reviews_flag_comment_len check (
    flag_comment is null or char_length(flag_comment) <= 2000
  );

alter table public.reviews drop constraint if exists reviews_admin_note_len;
alter table public.reviews
  add constraint reviews_admin_note_len check (char_length(admin_note) <= 2000);

update public.reviews
set status = 'published'
where status = 'pending';

alter table public.reviews alter column status set default 'published';

create index if not exists reviews_status_created on public.reviews (status, created_at desc);

create or replace function public.reviews_force_published()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.status := 'published';
  new.flag_reason := null;
  new.flag_comment := null;
  new.flagged_at := null;
  new.flagged_by := null;
  new.decided_at := null;
  new.decided_by := null;
  new.admin_note := '';
  return new;
end;
$$;

drop trigger if exists reviews_force_published on public.reviews;
create trigger reviews_force_published
  before insert on public.reviews
  for each row execute function public.reviews_force_published();

drop policy if exists reviews_couple_select on public.reviews;
drop policy if exists reviews_public_select on public.reviews;
drop policy if exists reviews_insert on public.reviews;
drop policy if exists reviews_vendor_update on public.reviews;
drop policy if exists reviews_admin_select on public.reviews;

revoke all on public.reviews from public, anon, authenticated;
grant select on public.reviews to anon, authenticated;
grant insert on public.reviews to authenticated;
grant select, insert, update, delete on public.reviews to service_role;

create policy reviews_couple_select on public.reviews
  for select to authenticated
  using (public.is_wedding_couple(wedding_id) or public.owns_vendor(vendor_id));

create policy reviews_admin_select on public.reviews
  for select to authenticated
  using (public.is_admin());

create policy reviews_public_select on public.reviews
  for select to anon, authenticated
  using (status in ('published', 'flagged'));

create policy reviews_insert on public.reviews
  for insert to authenticated
  with check (
    author_id = (select auth.uid())
    and public.is_wedding_couple(wedding_id)
  );

create or replace function public.flag_review(p_id uuid, p_reason text, p_comment text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  reason text := btrim(coalesce(p_reason, ''));
  comment text := btrim(coalesce(p_comment, ''));
  updated integer;
begin
  if uid is null then
    raise exception 'Connexion requise';
  end if;
  if reason not in ('abuse', 'personal_data', 'off_topic', 'suspected_fake') then
    raise exception 'Choisissez un motif de signalement';
  end if;
  if char_length(comment) < 2 or char_length(comment) > 2000 then
    raise exception 'Ajoutez un commentaire de signalement';
  end if;

  update public.reviews
  set
    status = 'flagged',
    flag_reason = reason,
    flag_comment = comment,
    flagged_at = now(),
    flagged_by = uid
  where id = p_id
    and public.owns_vendor(vendor_id)
    and status in ('published', 'flagged');

  get diagnostics updated = row_count;
  return updated > 0;
end;
$$;

create or replace function public.decide_review(p_id uuid, p_decision text, p_note text default '')
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  decision text := btrim(coalesce(p_decision, ''));
  note text := btrim(coalesce(p_note, ''));
  updated integer;
begin
  if uid is null or not public.is_admin() then
    raise exception 'Réservé aux administrateurs Ringlink';
  end if;
  if decision not in ('published', 'rejected') then
    raise exception 'Décision inconnue';
  end if;
  if char_length(note) > 2000 then
    raise exception 'Note trop longue';
  end if;

  update public.reviews
  set
    status = decision,
    decided_at = now(),
    decided_by = uid,
    admin_note = note
  where id = p_id
    and status in ('flagged', 'published', 'rejected', 'hidden', 'pending');

  get diagnostics updated = row_count;
  return updated > 0;
end;
$$;

revoke all on function public.reviews_force_published() from public, anon, authenticated;
revoke all on function public.flag_review(uuid, text, text) from public, anon;
grant execute on function public.flag_review(uuid, text, text) to authenticated;
revoke all on function public.decide_review(uuid, text, text) from public, anon;
grant execute on function public.decide_review(uuid, text, text) to authenticated;
