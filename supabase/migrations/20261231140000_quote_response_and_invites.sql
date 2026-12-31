-- Le couple du mariage répond à un devis envoyé. Le prestataire ne passe pas par cette fonction.
-- Les invitations en attente restent lisibles par la personne qui les a envoyées.

alter table public.quotes drop constraint if exists quotes_status;
alter table public.quotes
  add constraint quotes_status check (status in ('draft', 'sent', 'accepted', 'refused', 'invoiced'));

alter table public.quotes add column if not exists decline_reason text not null default '';
alter table public.quotes drop constraint if exists quotes_decline_reason_len;
alter table public.quotes
  add constraint quotes_decline_reason_len check (char_length(decline_reason) <= 500);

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
grant execute on function public.respond_to_quote(uuid, boolean, text) to authenticated;

drop policy if exists invitations_sender_select on public.invitations;
create policy invitations_sender_select on public.invitations
  for select to authenticated
  using (invited_by = (select auth.uid()));
