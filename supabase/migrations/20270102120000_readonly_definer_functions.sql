-- Bloque les écritures prestataire en lecture seule dans les fonctions SECURITY DEFINER.
-- Fichier de migration seulement : ne pas appliquer depuis cette PR.
-- Définitions reprises de la base de production, avec le contrôle ajouté en tête.

revoke all on function public.vendor_writes_allowed() from public;
revoke execute on function public.vendor_writes_allowed() from anon;
grant execute on function public.vendor_writes_allowed() to authenticated;


-- create_wedding
CREATE OR REPLACE FUNCTION public.create_wedding(p_partner_one text, p_partner_two text, p_wedding_date date, p_venue_name text, p_venue_city text, p_partner_one_last text DEFAULT NULL::text, p_partner_two_last text DEFAULT NULL::text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  uid uuid := auth.uid();
  account_role public.app_role;
  wid uuid;
begin
  if not public.vendor_writes_allowed() then
    raise exception 'Compte en lecture seule' using errcode = '42501';
  end if;
  if uid is null then
    raise exception 'Authentification requise';
  end if;

  select role into account_role from public.profiles where id = uid;
  if account_role is distinct from 'vendor' then
    raise exception 'Seuls les prestataires peuvent créer un mariage';
  end if;

  if char_length(btrim(coalesce(p_partner_one, ''))) < 2
    or char_length(btrim(coalesce(p_partner_two, ''))) < 2 then
    raise exception 'Indiquez les deux prénoms';
  end if;

  insert into public.weddings (
    created_by,
    partner_one_name,
    partner_one_last_name,
    partner_two_name,
    partner_two_last_name,
    wedding_date,
    venue_name,
    venue_city
  )
  values (
    uid,
    btrim(p_partner_one),
    public.blank_last_name(p_partner_one_last),
    btrim(p_partner_two),
    public.blank_last_name(p_partner_two_last),
    p_wedding_date,
    btrim(coalesce(p_venue_name, '')),
    btrim(coalesce(p_venue_city, ''))
  )
  returning id into wid;

  insert into public.wedding_members (wedding_id, user_id, member_role)
  values (wid, uid, 'vendor');

  return wid;
end;
$function$;


-- create_manual_lead
CREATE OR REPLACE FUNCTION public.create_manual_lead(p_names text, p_email text, p_phone text DEFAULT ''::text, p_wedding_date date DEFAULT NULL::date, p_place text DEFAULT ''::text, p_message text DEFAULT ''::text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  uid uuid := auth.uid();
  vid uuid;
  lead_id uuid;
  clean_email text := lower(btrim(coalesce(p_email, '')));
begin
  if not public.vendor_writes_allowed() then
    raise exception 'Compte en lecture seule' using errcode = '42501';
  end if;
  if uid is null then
    raise exception 'Authentification requise';
  end if;
  select id into vid from public.vendor_profiles where user_id = uid;
  if vid is null then
    raise exception 'Réservé au prestataire';
  end if;
  if char_length(btrim(coalesce(p_names, ''))) < 2 then
    raise exception 'Indiquez les noms du couple';
  end if;
  if clean_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'Indiquez un e-mail valide';
  end if;
  if p_message is not null and char_length(p_message) > 2000 then
    raise exception 'Le message est trop long';
  end if;
  insert into public.leads (vendor_id, full_names, email, phone, wedding_date, place, message, status)
  values (
    vid,
    left(btrim(p_names), 160),
    clean_email,
    left(btrim(coalesce(p_phone, '')), 40),
    p_wedding_date,
    left(btrim(coalesce(p_place, '')), 160),
    left(btrim(coalesce(p_message, '')), 2000),
    'nouvelle'
  )
  returning id into lead_id;
  return lead_id;
end;
$function$;


-- issue_invoice_from_quote
CREATE OR REPLACE FUNCTION public.issue_invoice_from_quote(p_quote uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  q public.quotes%rowtype;
  seller text;
  siret text := '';
  address text := '';
  exempt boolean := true;
  terms text := 'Paiement à réception';
  client text;
  new_id uuid;
begin
  if not public.vendor_writes_allowed() then
    raise exception 'Compte en lecture seule' using errcode = '42501';
  end if;
  select * into q from public.quotes where id = p_quote;
  if not found then
    raise exception 'Devis introuvable';
  end if;
  if not public.owns_vendor(q.vendor_id) or not public.is_wedding_vendor(q.wedding_id) then
    raise exception 'Interdit';
  end if;
  if q.status = 'invoiced' or exists (select 1 from public.invoices i where i.quote_id = q.id) then
    raise exception 'Déjà facturé';
  end if;

  select v.business_name into seller
  from public.vendor_profiles v
  where v.id = q.vendor_id;

  select b.siret, b.legal_address, b.vat_exempt, b.payment_terms
    into siret, address, exempt, terms
  from public.vendor_billing_identity b
  where b.vendor_id = q.vendor_id;

  select trim(both ' ' from concat_ws(' & ',
    nullif(trim(concat_ws(' ', w.partner_one_name, w.partner_one_last_name)), ''),
    nullif(trim(concat_ws(' ', w.partner_two_name, w.partner_two_last_name)), '')
  ))
  into client
  from public.weddings w
  where w.id = q.wedding_id;

  insert into public.invoices (
    wedding_id, vendor_id, quote_id, number, title, amount_cents, due_on, status,
    seller_name, seller_siret, seller_address, client_name, vat_exempt, payment_terms
  ) values (
    q.wedding_id,
    q.vendor_id,
    q.id,
    0,
    q.title,
    q.amount_cents,
    (current_date + 14),
    'pending',
    coalesce(seller, ''),
    coalesce(siret, ''),
    coalesce(address, ''),
    coalesce(client, ''),
    coalesce(exempt, true),
    coalesce(nullif(terms, ''), 'Paiement à réception')
  )
  returning id into new_id;

  update public.quotes set status = 'invoiced' where id = q.id;
  return new_id;
end;
$function$;


-- replace_vendor_vault_file
CREATE OR REPLACE FUNCTION public.replace_vendor_vault_file(p_id uuid, p_path text, p_name text, p_mime text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  uid uuid := auth.uid();
  rec public.vendor_vault_files%rowtype;
begin
  if not public.vendor_writes_allowed() then
    raise exception 'Compte en lecture seule' using errcode = '42501';
  end if;
  if uid is null then
    raise exception 'Authentification requise';
  end if;
  select f.* into rec
  from public.vendor_vault_files f
  join public.vendor_profiles v on v.id = f.vendor_id
  where f.id = p_id and v.user_id = uid;
  if rec.id is null then
    raise exception 'Document introuvable';
  end if;
  if p_path is null or p_path not like 'coffre/' || uid::text || '/%' then
    raise exception 'Fichier invalide';
  end if;
  insert into public.vendor_vault_versions (file_id, storage_path, file_name)
  values (rec.id, rec.storage_path, rec.file_name);
  update public.vendor_vault_files
    set storage_path = left(p_path, 500),
        file_name = left(btrim(coalesce(p_name, 'document')), 180),
        mime_type = left(coalesce(p_mime, ''), 120),
        updated_at = now()
    where id = rec.id;
end;
$function$;


-- share_vendor_vault
CREATE OR REPLACE FUNCTION public.share_vendor_vault(p_file uuid, p_wedding uuid, p_couple boolean, p_users uuid[])
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  uid uuid := auth.uid();
  rec public.vendor_vault_files%rowtype;
  studio text;
  person uuid;
  inserted uuid;
begin
  if not public.vendor_writes_allowed() then
    raise exception 'Compte en lecture seule' using errcode = '42501';
  end if;
  if uid is null then
    raise exception 'Authentification requise';
  end if;
  if not public.is_wedding_member(p_wedding) then
    raise exception 'Vous n''êtes pas sur ce mariage';
  end if;
  select f.* into rec
  from public.vendor_vault_files f
  join public.vendor_profiles v on v.id = f.vendor_id
  where f.id = p_file and v.user_id = uid;
  select nullif(btrim(business_name), '') into studio
  from public.vendor_profiles where user_id = uid;
  if rec.id is null then
    raise exception 'Document introuvable';
  end if;

  if p_couple then
    insert into public.vendor_vault_shares (file_id, wedding_id, recipient_user_id)
    values (rec.id, p_wedding, null)
    on conflict (file_id, wedding_id) where recipient_user_id is null do nothing
    returning id into inserted;
    if inserted is not null then
      for person in
        select user_id from public.wedding_members
        where wedding_id = p_wedding and member_role = 'couple'
      loop
        insert into public.wedding_notifications (wedding_id, author_id, kind, body, recipient_user_id)
        values (
          p_wedding,
          uid,
          'reminder',
          left(coalesce(studio, 'Un prestataire') || ' a partagé ' || rec.title || '.', 500),
          person
        );
      end loop;
    end if;
  end if;

  foreach person in array coalesce(p_users, '{}'::uuid[])
  loop
    if person = uid then
      continue;
    end if;
    if not exists (
      select 1 from public.wedding_members
      where wedding_id = p_wedding and user_id = person and member_role = 'vendor'
    ) then
      continue;
    end if;
    insert into public.vendor_vault_shares (file_id, wedding_id, recipient_user_id)
    values (rec.id, p_wedding, person)
    on conflict (file_id, wedding_id, recipient_user_id) where recipient_user_id is not null do nothing
    returning id into inserted;
    if inserted is not null then
      insert into public.wedding_notifications (wedding_id, author_id, kind, body, recipient_user_id)
      values (
        p_wedding,
        uid,
        'reminder',
        left(coalesce(studio, 'Un prestataire') || ' a partagé ' || rec.title || '.', 500),
        person
      );
    end if;
  end loop;
end;
$function$;


-- share_auto_vault
CREATE OR REPLACE FUNCTION public.share_auto_vault(p_wedding uuid, p_vendor_user uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  rec record;
  studio text;
  person uuid;
  inserted uuid;
begin
  if not public.vendor_writes_allowed() then
    raise exception 'Compte en lecture seule' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.wedding_members
    where wedding_id = p_wedding and member_role = 'couple'
  ) then
    return;
  end if;
  if not exists (
    select 1 from public.wedding_members
    where wedding_id = p_wedding and user_id = p_vendor_user and member_role = 'vendor'
  ) then
    return;
  end if;
  select nullif(btrim(business_name), '') into studio
  from public.vendor_profiles where user_id = p_vendor_user;

  for rec in
    select f.id, f.title
    from public.vendor_vault_files f
    join public.vendor_profiles v on v.id = f.vendor_id
    where v.user_id = p_vendor_user and f.auto_share
  loop
    insert into public.vendor_vault_shares (file_id, wedding_id, recipient_user_id)
    values (rec.id, p_wedding, null)
    on conflict (file_id, wedding_id) where recipient_user_id is null do nothing
    returning id into inserted;
    if inserted is null then
      continue;
    end if;
    for person in
      select user_id from public.wedding_members
      where wedding_id = p_wedding and member_role = 'couple'
    loop
      insert into public.wedding_notifications (wedding_id, author_id, kind, body, recipient_user_id)
      values (
        p_wedding,
        p_vendor_user,
        'reminder',
        left(coalesce(studio, 'Un prestataire') || ' a partagé ' || rec.title || '.', 500),
        person
      );
    end loop;
  end loop;
end;
$function$;


-- set_next_invoice_number
CREATE OR REPLACE FUNCTION public.set_next_invoice_number(p_next integer)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  vid uuid;
  last_issued integer;
begin
  if not public.vendor_writes_allowed() then
    raise exception 'Compte en lecture seule' using errcode = '42501';
  end if;
  select id into vid from public.vendor_profiles where user_id = auth.uid();
  if vid is null or p_next is null or p_next < 1 then
    raise exception 'Numéro refusé';
  end if;
  select coalesce(max(number), 0) into last_issued from public.invoices where vendor_id = vid;
  if p_next <> last_issued + 1 and p_next <= last_issued then
    raise exception 'Numéro déjà utilisé';
  end if;
  insert into public.vendor_invoice_counters (vendor_id, last_number)
  values (vid, p_next - 1)
  on conflict (vendor_id) do update set last_number = excluded.last_number;
  return p_next;
end;
$function$;


-- ensure_vendor_referral_code
CREATE OR REPLACE FUNCTION public.ensure_vendor_referral_code()
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  uid uuid := auth.uid();
  vid uuid;
  existing text;
  candidate text;
  attempt integer := 0;
begin
  if not public.vendor_writes_allowed() then
    raise exception 'Compte en lecture seule' using errcode = '42501';
  end if;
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
$function$;


-- claim_referral_code
CREATE OR REPLACE FUNCTION public.claim_referral_code(p_code text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  uid uuid := auth.uid();
  vid uuid;
  referrer uuid;
  clean text := upper(btrim(coalesce(p_code, '')));
begin
  if not public.vendor_writes_allowed() then
    raise exception 'Compte en lecture seule' using errcode = '42501';
  end if;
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
$function$;


-- open_couple_demo
CREATE OR REPLACE FUNCTION public.open_couple_demo()
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  uid uuid := auth.uid();
  account_role public.app_role;
  wid uuid;
  business text;
begin
  if not public.vendor_writes_allowed() then
    raise exception 'Compte en lecture seule' using errcode = '42501';
  end if;
  if uid is null then
    raise exception 'Authentification requise';
  end if;

  select role into account_role from public.profiles where id = uid;
  if account_role is distinct from 'vendor' then
    raise exception 'Seul un prestataire peut ouvrir l''espace démo';
  end if;

  perform set_config('vow.demo_write', 'on', true);

  select id into wid
  from public.weddings
  where created_by = uid and is_demo
  limit 1;

  if wid is not null then
    update public.weddings
    set couple_preview = true
    where id = wid;
    perform public.seed_demo_slots(wid, uid);
    return wid;
  end if;

  select coalesce(nullif(btrim(business_name), ''), 'Essai')
    into business
  from public.vendor_profiles
  where user_id = uid;

  insert into public.weddings (
    created_by,
    partner_one_name,
    partner_two_name,
    wedding_date,
    venue_name,
    venue_city,
    is_demo,
    couple_preview
  )
  values (
    uid,
    'Démo',
    left(coalesce(business, 'Essai'), 80),
    (current_date + 60),
    'Espace démo',
    '',
    true,
    true
  )
  returning id into wid;

  insert into public.wedding_members (wedding_id, user_id, member_role)
  values (wid, uid, 'vendor');

  perform public.seed_demo_slots(wid, uid);
  return wid;
end;
$function$;


-- merge_weddings
CREATE OR REPLACE FUNCTION public.merge_weddings(p_keep uuid, p_drop uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  rel record;
  row record;
  drop_role public.app_role;
  keep_role public.app_role;
begin
  if not public.vendor_writes_allowed() then
    raise exception 'Compte en lecture seule' using errcode = '42501';
  end if;
  if p_keep is null or p_drop is null or p_keep = p_drop then
    return p_keep;
  end if;
  if not exists (select 1 from public.weddings where id = p_keep) then
    raise exception 'Mariage à conserver introuvable';
  end if;
  if not exists (select 1 from public.weddings where id = p_drop) then
    raise exception 'Mariage à fusionner introuvable';
  end if;

  perform set_config('vow.merge_weddings', 'on', true);

  select p.role into drop_role
  from public.weddings w
  join public.profiles p on p.id = w.created_by
  where w.id = p_drop;
  select p.role into keep_role
  from public.weddings w
  join public.profiles p on p.id = w.created_by
  where w.id = p_keep;

  if drop_role = 'vendor' and keep_role is distinct from 'vendor' then
    update public.weddings keep
    set partner_one_name = drop_row.partner_one_name,
        partner_one_last_name = drop_row.partner_one_last_name,
        partner_two_name = drop_row.partner_two_name,
        partner_two_last_name = drop_row.partner_two_last_name,
        wedding_date = drop_row.wedding_date,
        venue_name = case when btrim(drop_row.venue_name) <> '' then drop_row.venue_name else keep.venue_name end,
        venue_city = case when btrim(drop_row.venue_city) <> '' then drop_row.venue_city else keep.venue_city end
    from public.weddings drop_row
    where keep.id = p_keep and drop_row.id = p_drop;
  end if;

  perform public.relocate_wedding_storage(p_keep, p_drop);

  insert into public.wedding_members (wedding_id, user_id, member_role)
  select p_keep, user_id, member_role
  from public.wedding_members
  where wedding_id = p_drop
  on conflict (wedding_id, user_id) do nothing;
  delete from public.wedding_members where wedding_id = p_drop;

  for rel in
    select c.relname
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    join pg_attribute a on a.attrelid = c.oid
    where n.nspname = 'public'
      and c.relkind = 'r'
      and a.attname = 'wedding_id'
      and a.attnum > 0
      and not a.attisdropped
      and c.relname <> 'wedding_members'
  loop
    for row in execute format('select ctid from public.%I where wedding_id = $1', rel.relname) using p_drop
    loop
      begin
        execute format('update public.%I set wedding_id = $1 where ctid = $2', rel.relname)
          using p_keep, row.ctid;
      exception when unique_violation then
        execute format('delete from public.%I where ctid = $1', rel.relname) using row.ctid;
      end;
    end loop;
  end loop;

  delete from public.weddings where id = p_drop;
  return p_keep;
end;
$function$;


-- accept_invitation
CREATE OR REPLACE FUNCTION public.accept_invitation(p_token text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  uid uuid := auth.uid();
  invite public.invitations%rowtype;
  user_email text;
  account_role public.app_role;
  notice text;
begin
  if not public.vendor_writes_allowed() then
    raise exception 'Compte en lecture seule' using errcode = '42501';
  end if;
  if uid is null then
    raise exception 'Authentification requise';
  end if;

  select * into invite from public.invitations where token = p_token;
  if not found then
    raise exception 'Invitation introuvable';
  end if;

  if invite.accepted_at is not null then
    if invite.accepted_by = uid then
      return invite.wedding_id;
    end if;
    raise exception 'Cette invitation a déjà été utilisée';
  end if;

  if invite.expires_at <= now() then
    raise exception 'Cette invitation a expiré';
  end if;

  user_email := lower(coalesce(auth.jwt() ->> 'email', ''));
  if user_email = '' or user_email <> lower(invite.email) then
    raise exception 'Cette invitation est destinée à une autre adresse e-mail';
  end if;

  select role into account_role from public.profiles where id = uid;
  if account_role is null then
    raise exception 'Profil introuvable';
  end if;
  if account_role is distinct from invite.invited_role then
    raise exception 'Cette invitation ne correspond pas à votre type de compte';
  end if;

  if invite.invited_role = 'vendor'
     and invite.invitee_trade in ('photographer', 'videographer', 'dj', 'florist', 'caterer', 'venue', 'planner', 'beauty', 'officiant', 'other') then
    update public.vendor_profiles
    set category = invite.invitee_trade::public.vendor_category
    where user_id = uid
      and category = 'other';
  end if;

  insert into public.wedding_members (wedding_id, user_id, member_role)
  values (invite.wedding_id, uid, invite.invited_role)
  on conflict (wedding_id, user_id) do nothing;

  update public.invitations
  set accepted_at = now(),
      accepted_by = uid
  where id = invite.id
    and accepted_at is null;

  notice := case
    when invite.invited_role = 'vendor' and btrim(coalesce(invite.invitee_name, '')) <> '' then btrim(invite.invitee_name) || ' a rejoint le mariage.'
    when invite.invited_role = 'vendor' then 'Le prestataire a rejoint le mariage.'
    else 'Le couple a rejoint le mariage.'
  end;

  insert into public.notification_reads (notification_id, user_id)
  select n.id, uid
  from public.wedding_notifications n
  where n.wedding_id = invite.wedding_id
  on conflict (notification_id, user_id) do nothing;

  insert into public.wedding_notifications (wedding_id, author_id, kind, body)
  values (invite.wedding_id, uid, 'reminder', notice);

  return invite.wedding_id;
end;
$function$;


-- accept_team_invite
CREATE OR REPLACE FUNCTION public.accept_team_invite(p_token text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  invite public.vendor_team_invites%rowtype;
  uid uuid := auth.uid();
  account public.app_role;
begin
  if not public.vendor_writes_allowed() then
    raise exception 'Compte en lecture seule' using errcode = '42501';
  end if;
  if uid is null then
    raise exception 'Authentification requise';
  end if;
  select * into invite from public.vendor_team_invites where token = p_token;
  if not found or invite.expires_at <= now() then
    raise exception 'Invitation introuvable';
  end if;
  if invite.accepted_at is not null then
    return invite.vendor_id;
  end if;
  if lower(coalesce(auth.jwt() ->> 'email', '')) <> lower(invite.email) then
    raise exception 'Cette invitation est destinée à une autre adresse';
  end if;
  select role into account from public.profiles where id = uid;
  if account is distinct from 'vendor' then
    raise exception 'Le compte doit être un compte prestataire';
  end if;
  insert into public.vendor_members (vendor_id, user_id, team_role)
  values (invite.vendor_id, uid, 'member')
  on conflict (vendor_id, user_id) do nothing;
  update public.vendor_team_invites set accepted_at = now() where id = invite.id;
  return invite.vendor_id;
end;
$function$;
