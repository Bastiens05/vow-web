-- Applied. A table-level GRANT ALL makes `revoke select (token)` a no-op.
-- Drop table-level SELECT, then grant every column except token.
-- The app deletes a pending invitation as the sender. It never inserts
-- or updates the table directly (those go through security definer functions),
-- so anon loses insert, update and delete. Authenticated keeps them.

revoke select on table public.invitations from public, anon, authenticated;

grant select (
  id,
  wedding_id,
  email,
  invited_role,
  invited_by,
  expires_at,
  accepted_at,
  accepted_by,
  invitee_name,
  invitee_trade,
  invite_source,
  created_at
) on table public.invitations to authenticated;

revoke insert, update, delete on table public.invitations from public, anon;

do $$
begin
  if has_column_privilege('public', 'public.invitations', 'token', 'select')
     or has_column_privilege('anon', 'public.invitations', 'token', 'select')
     or has_column_privilege('authenticated', 'public.invitations', 'token', 'select') then
    raise exception 'la colonne token reste lisible';
  end if;
end
$$;
