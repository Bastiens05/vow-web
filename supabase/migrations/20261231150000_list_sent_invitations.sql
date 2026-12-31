-- Le jeton d'invitation n'est pas lisible en SELECT direct. La personne qui a envoyé
-- l'invitation récupère ses invitations en attente, jeton compris, pour recopier le lien.

create or replace function public.list_sent_invitations(p_wedding uuid)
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
  created_at timestamptz,
  invite_source text
)
language sql
stable
security definer
set search_path = public
as $$
  select
    i.id,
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
    i.created_at,
    i.invite_source
  from public.invitations i
  where i.wedding_id = p_wedding
    and i.invited_by = auth.uid()
  order by i.created_at desc;
$$;

revoke all on function public.list_sent_invitations(uuid) from public, anon;
grant execute on function public.list_sent_invitations(uuid) to authenticated;
