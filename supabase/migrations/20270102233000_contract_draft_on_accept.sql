-- Contrat brouillon créé à l'acceptation du devis, hors contexte RLS du couple.
-- Fichier de migration seulement : ne pas appliquer depuis cette PR.
-- Additif : ne modifie pas les fichiers 230100 à 230500.

create or replace function public.create_contract_draft_on_accept(p_quote_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  rec public.quotes%rowtype;
  existing uuid;
  created uuid;
  couple_label text;
  vendor_label text;
  body_text text;
begin
  if uid is null then
    raise exception 'Authentification requise';
  end if;
  select * into rec from public.quotes where id = p_quote_id;
  if rec.id is null then
    raise exception 'Devis introuvable';
  end if;
  if rec.status not in ('accepted', 'invoiced') then
    raise exception 'Le devis n''est pas accepté';
  end if;
  if not public.is_wedding_couple(rec.wedding_id) and not public.owns_vendor(rec.vendor_id) then
    raise exception 'Accès refusé';
  end if;

  select id into existing from public.wedding_contracts where quote_id = rec.id;
  if existing is not null then
    return existing;
  end if;

  select trim(both ' &' from concat_ws(' & ', nullif(w.partner_one_name, ''), nullif(w.partner_two_name, '')))
    into couple_label
  from public.weddings w
  where w.id = rec.wedding_id;
  select coalesce(nullif(v.business_name, ''), 'Prestataire')
    into vendor_label
  from public.vendor_profiles v
  where v.id = rec.vendor_id;

  body_text := left(
    concat_ws(
      E'\n',
      'Contrat de prestation',
      '',
      'Entre ' || coalesce(vendor_label, 'Prestataire') || ', ci-après « le prestataire »,',
      'et ' || coalesce(nullif(couple_label, ''), 'Couple') || ', ci-après « le couple ».',
      '',
      'Devis accepté : ' || rec.title,
      'Montant total : ' || to_char(rec.amount_cents / 100.0, 'FM999999990.00') || ' €',
      '',
      'Le prestataire complète ce brouillon avant envoi. Rien n''est transmis au couple sans son action.'
    ),
    20000
  );

  insert into public.wedding_contracts (wedding_id, vendor_id, quote_id, title, body, status)
  values (rec.wedding_id, rec.vendor_id, rec.id, 'Contrat de prestation', body_text, 'draft')
  on conflict (quote_id) do update set updated_at = public.wedding_contracts.updated_at
  returning id into created;

  return created;
end;
$$;

revoke all on function public.create_contract_draft_on_accept(uuid) from public, anon;
grant execute on function public.create_contract_draft_on_accept(uuid) to authenticated, service_role;

create or replace function public.respond_to_quote(p_id uuid, p_accept boolean, p_reason text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  rec public.quotes%rowtype;
  vendor_user uuid;
  reason text := left(btrim(coalesce(p_reason, '')), 500);
begin
  if uid is null then
    raise exception 'Authentification requise';
  end if;
  select * into rec from public.quotes where id = p_id;
  if rec.id is null then
    raise exception 'Devis introuvable';
  end if;
  if not public.is_wedding_couple(rec.wedding_id) then
    raise exception 'Réservé aux mariés';
  end if;
  if rec.status <> 'sent' then
    raise exception 'Ce devis n''attend plus de réponse';
  end if;
  update public.quotes
    set status = case when p_accept then 'accepted' else 'refused' end,
        decline_reason = case when p_accept then '' else reason end
    where id = rec.id;
  if p_accept then
    perform public.create_contract_draft_on_accept(rec.id);
  end if;
  select user_id into vendor_user from public.vendor_profiles where id = rec.vendor_id;
  if vendor_user is not null then
    insert into public.wedding_notifications (wedding_id, author_id, kind, body, recipient_user_id)
    values (
      rec.wedding_id,
      uid,
      'reminder',
      left(
        case
          when p_accept then 'Devis accepté : ' || rec.title || '.'
          when reason <> '' then 'Devis refusé : ' || rec.title || '. ' || reason
          else 'Devis refusé : ' || rec.title || '.'
        end,
        500
      ),
      vendor_user
    );
  end if;
end;
$$;

revoke all on function public.respond_to_quote(uuid, boolean, text) from public, anon;
grant execute on function public.respond_to_quote(uuid, boolean, text) to authenticated, service_role;

create or replace function public.respond_to_quote_with_options(
  p_id uuid,
  p_accept boolean,
  p_reason text,
  p_selected uuid[]
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  rec public.quotes%rowtype;
  line_count integer := 0;
  after_lines integer := 0;
  global_off integer := 0;
  total integer := 0;
begin
  if uid is null then
    raise exception 'Authentification requise';
  end if;
  select * into rec from public.quotes where id = p_id;
  if rec.id is null then
    raise exception 'Devis introuvable';
  end if;
  if not public.is_wedding_couple(rec.wedding_id) then
    raise exception 'Réservé aux mariés';
  end if;
  if rec.status <> 'sent' then
    raise exception 'Ce devis n''attend plus de réponse';
  end if;

  if p_accept then
    update public.quote_lines
      set selected = case
        when optional or kind = 'option' then id = any (coalesce(p_selected, '{}'::uuid[]))
        else true
      end
      where quote_id = rec.id;

    select count(*)::integer into line_count
    from public.quote_lines
    where quote_id = rec.id;

    select coalesce(sum(
      public.quote_line_net_cents(quantity, unit_price_cents, discount_percent, discount_cents)
    ), 0)::integer
      into after_lines
    from public.quote_lines
    where quote_id = rec.id and selected;

    if line_count > 0 then
      if rec.discount_kind = 'amount' then
        global_off := least(after_lines, greatest(0, rec.discount_value));
      else
        global_off := round(after_lines * (least(100, greatest(0, rec.discount_value)) / 100.0));
      end if;
      total := greatest(0, after_lines - global_off);
      update public.quotes set amount_cents = total where id = rec.id;
    end if;
  end if;

  perform public.respond_to_quote(p_id, p_accept, p_reason);
end;
$$;

revoke all on function public.quote_line_net_cents(numeric, integer, numeric, integer) from public, anon;
grant execute on function public.quote_line_net_cents(numeric, integer, numeric, integer) to authenticated, service_role;
revoke all on function public.respond_to_quote_with_options(uuid, boolean, text, uuid[]) from public, anon;
grant execute on function public.respond_to_quote_with_options(uuid, boolean, text, uuid[]) to authenticated, service_role;

-- Fonctions du parcours déjà présentes : l'exécution reste ouverte au rôle qui les appelle.
grant execute on function public.is_wedding_couple(uuid) to authenticated, service_role;
grant execute on function public.owns_vendor(uuid) to authenticated, service_role;
grant execute on function public.is_wedding_vendor(uuid) to authenticated, service_role;
grant execute on function public.vendor_writes_allowed() to authenticated, service_role;
