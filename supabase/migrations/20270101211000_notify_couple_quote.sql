-- Notification couple à l'envoi d'un devis.
-- Fichier de migration uniquement. Ne pas appliquer depuis l'aperçu :
-- preview et production partagent la base.

create or replace function public.notify_couple_quote(p_wedding_id uuid, p_quote_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  quote public.quotes%rowtype;
  recipient uuid;
begin
  if uid is null then
    raise exception 'Authentification requise';
  end if;
  select * into quote from public.quotes where id = p_quote_id and wedding_id = p_wedding_id;
  if quote.id is null then
    raise exception 'Devis introuvable';
  end if;
  if not public.owns_vendor(quote.vendor_id) then
    raise exception 'Réservé au prestataire';
  end if;
  for recipient in
    select m.user_id
    from public.wedding_members m
    where m.wedding_id = p_wedding_id
      and m.member_role = 'couple'
      and m.user_id is distinct from uid
  loop
    insert into public.wedding_notifications (wedding_id, author_id, kind, body, recipient_user_id)
    values (p_wedding_id, uid, 'reminder', 'Nouveau devis à accepter', recipient);
  end loop;
end;
$$;

revoke all on function public.notify_couple_quote(uuid, uuid) from public, anon;
grant execute on function public.notify_couple_quote(uuid, uuid) to authenticated;
