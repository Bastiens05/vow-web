-- Acceptation d'un devis par le couple, et lecture des invitations émises par le prestataire.
-- Fichier prêt pour validation. Ne pas l'exécuter tant que Bastien ne l'a pas accepté.
-- La clé service_role n'est pas disponible sur la preview : ces fonctions SECURITY DEFINER
-- permettent la transition sans contourner l'appartenance au mariage.

create or replace function public.accept_wedding_quote(p_quote uuid)
returns public.quotes
language plpgsql
security definer
set search_path = public
as $$
declare
  current public.quotes;
begin
  select * into current from public.quotes where id = p_quote;
  if current.id is null then
    raise exception 'Devis introuvable';
  end if;
  if not public.is_wedding_couple(current.wedding_id) then
    raise exception 'Seul le couple peut accepter ce devis';
  end if;
  if current.status is distinct from 'sent' then
    raise exception 'Le devis doit être envoyé pour être accepté';
  end if;
  update public.quotes
     set status = 'accepted'
   where id = p_quote
     and wedding_id = current.wedding_id
     and status = 'sent'
  returning * into current;
  if current.id is null then
    raise exception 'Le devis n''a pas été accepté';
  end if;
  return current;
end;
$$;

revoke all on function public.accept_wedding_quote(uuid) from public, anon;
grant execute on function public.accept_wedding_quote(uuid) to authenticated;

create or replace function public.vendor_invitation_cards(p_wedding uuid)
returns table (
  id uuid,
  wedding_id uuid,
  email text,
  token text,
  invited_role public.app_role,
  invited_by uuid,
  expires_at timestamptz,
  accepted_at timestamptz,
  accepted_by uuid,
  invitee_name text,
  invitee_trade text,
  invite_source text,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select i.id,
         i.wedding_id,
         i.email,
         i.token,
         i.invited_role,
         i.invited_by,
         i.expires_at,
         i.accepted_at,
         i.accepted_by,
         i.invitee_name,
         i.invitee_trade,
         i.invite_source,
         i.created_at
  from public.invitations i
  where i.wedding_id = p_wedding
    and i.invited_by = auth.uid()
    and (
      public.is_wedding_vendor(p_wedding)
      or public.is_wedding_couple(p_wedding)
    );
$$;

revoke all on function public.vendor_invitation_cards(uuid) from public, anon;
grant execute on function public.vendor_invitation_cards(uuid) to authenticated;
