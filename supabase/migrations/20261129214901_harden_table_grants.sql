-- Replayable. Not applied yet.
-- Table-level GRANT ALL leaves TRUNCATE, REFERENCES and TRIGGER in place.
-- Drop every privilege, then give authenticated only the verbs the app uses.
-- anon and public receive nothing.

revoke all on table public.guest_diets from public, anon, authenticated;
grant select, insert, update, delete on table public.guest_diets to authenticated;

revoke all on table public.budget_posts from public, anon, authenticated;
grant select, insert, update, delete on table public.budget_posts to authenticated;

revoke all on table public.budget_deposits from public, anon, authenticated;
grant select, insert, update, delete on table public.budget_deposits to authenticated;

revoke all on table public.wedding_tasks from public, anon, authenticated;
grant select, insert, update, delete on table public.wedding_tasks to authenticated;

revoke all on table public.questionnaire_drafts from public, anon, authenticated;
grant select, insert, update, delete on table public.questionnaire_drafts to authenticated;

revoke all on table public.shot_items from public, anon, authenticated;
grant select, insert, update, delete on table public.shot_items to authenticated;

revoke all on table public.guest_families from public, anon, authenticated;
grant select, insert, update, delete on table public.guest_families to authenticated;

revoke all on table public.guest_family_members from public, anon, authenticated;
grant select, insert, update, delete on table public.guest_family_members to authenticated;

revoke all on table public.beauty_plans from public, anon, authenticated;
grant select, insert, update, delete on table public.beauty_plans to authenticated;

revoke all on table public.beauty_slots from public, anon, authenticated;
grant select, insert, update, delete on table public.beauty_slots to authenticated;

revoke all on table public.bubble_documents from public, anon, authenticated;
grant select, insert, update, delete on table public.bubble_documents to authenticated;

revoke all on table public.timeline_personal_shifts from public, anon, authenticated;
grant select, insert, update, delete on table public.timeline_personal_shifts to authenticated;

revoke all on table public.wedding_places from public, anon, authenticated;
grant select, insert, update, delete on table public.wedding_places to authenticated;

revoke all on table public.seating_tables from public, anon, authenticated;
grant select, insert, update, delete on table public.seating_tables to authenticated;

revoke all on table public.seating_assignments from public, anon, authenticated;
grant select, insert, update, delete on table public.seating_assignments to authenticated;

-- The app selects explicit columns and deletes a pending invitation.
-- Insert and update go through security-definer functions. The token stays hidden.
revoke all on table public.invitations from public, anon, authenticated;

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

grant delete on table public.invitations to authenticated;

do $$
begin
  if has_column_privilege('public', 'public.invitations', 'token', 'select')
     or has_column_privilege('anon', 'public.invitations', 'token', 'select')
     or has_column_privilege('authenticated', 'public.invitations', 'token', 'select') then
    raise exception 'la colonne token reste lisible';
  end if;
end
$$;
