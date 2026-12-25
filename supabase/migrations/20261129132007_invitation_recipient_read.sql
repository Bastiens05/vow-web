-- Replayable. Not applied yet.
-- A wedding vendor no longer reads every invitation on the marriage.
-- The couple still reads the rows. The token column is not selectable:
-- the issuing couple receives it from couple_invitation_cards only.
-- accept_invitation and decline_invitation already reject a token when
-- auth.jwt() ->> 'email' does not match invitations.email.

revoke select (token) on table public.invitations from public, anon, authenticated;

drop policy if exists invitations_select on public.invitations;
create policy invitations_select on public.invitations
  for select to authenticated
  using (
    lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    or accepted_by = auth.uid()
  );

drop policy if exists invitations_delete on public.invitations;
create policy invitations_delete on public.invitations
  for delete to authenticated
  using (
    accepted_at is null
    and invited_by = auth.uid()
  );
