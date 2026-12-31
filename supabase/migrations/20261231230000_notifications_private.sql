-- Notifications privées : destinataire explicite, plus d'extrait de message, RLS stricte.
-- Idempotente. Ne pas appliquer depuis l'aperçu : preview et production partagent la base.

create or replace function public.messages_notify()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  recipient uuid;
begin
  -- Destinataires : le prestataire du fil, et chaque membre couple, sauf l'auteur.
  for recipient in
    select distinct uid from (
      select new.vendor_user_id as uid
      where new.vendor_user_id is not null
      union
      select m.user_id
      from public.wedding_members m
      where m.wedding_id = new.wedding_id
        and m.member_role = 'couple'
    ) s
    where uid is not null
      and uid is distinct from new.author_id
  loop
    insert into public.wedding_notifications (wedding_id, author_id, kind, body, message_id, recipient_user_id)
    values (new.wedding_id, new.author_id, 'message', 'Nouveau message', new.id, recipient);
  end loop;
  return new;
end;
$$;

-- Nettoyage des extraits déjà enregistrés. Le texte privé ne reste plus dans body.
update public.wedding_notifications
set body = 'Nouveau message'
where kind = 'message'
  and body is distinct from 'Nouveau message';

-- Recopie chaque notification de message sans destinataire vers les personnes autorisées.
insert into public.wedding_notifications (wedding_id, author_id, kind, body, message_id, recipient_user_id, created_at)
select n.wedding_id, n.author_id, n.kind, 'Nouveau message', n.message_id, r.uid, n.created_at
from public.wedding_notifications n
join public.messages m on m.id = n.message_id
join lateral (
  select distinct uid from (
    select m.vendor_user_id as uid
    where m.vendor_user_id is not null
    union
    select wm.user_id
    from public.wedding_members wm
    where wm.wedding_id = n.wedding_id
      and wm.member_role = 'couple'
  ) s
  where uid is not null
    and uid is distinct from n.author_id
) r on true
where n.kind = 'message'
  and n.recipient_user_id is null
  and not exists (
    select 1
    from public.wedding_notifications existing
    where existing.message_id is not distinct from n.message_id
      and existing.recipient_user_id = r.uid
      and existing.kind = 'message'
  );

delete from public.wedding_notifications
where kind = 'message'
  and recipient_user_id is null;

-- Les autres notifications sans destinataire deviennent une ligne par membre, hors auteur.
insert into public.wedding_notifications (wedding_id, author_id, kind, body, message_id, recipient_user_id, created_at)
select n.wedding_id, n.author_id, n.kind, n.body, n.message_id, m.user_id, n.created_at
from public.wedding_notifications n
join public.wedding_members m on m.wedding_id = n.wedding_id
where n.recipient_user_id is null
  and n.kind is distinct from 'message'
  and m.user_id is distinct from n.author_id
  and not exists (
    select 1
    from public.wedding_notifications existing
    where existing.wedding_id = n.wedding_id
      and existing.kind = n.kind
      and existing.recipient_user_id = m.user_id
      and existing.created_at = n.created_at
      and existing.body = n.body
  );

delete from public.wedding_notifications
where recipient_user_id is null;

drop policy if exists wedding_notifications_select on public.wedding_notifications;
create policy wedding_notifications_select on public.wedding_notifications
  for select to authenticated
  using (recipient_user_id = auth.uid());

drop policy if exists wedding_notifications_insert on public.wedding_notifications;
-- Les insertions restent réservées aux fonctions security definer déjà en place.
