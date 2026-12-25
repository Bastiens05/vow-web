-- Les avis « Nouveau compte… » contiennent l'e-mail d'un autre inscrit.
-- La lecture était déjà limitée à is_admin(). On la réécrit pour qu'elle le reste,
-- et on retire la table du temps réel : un abonné ne doit pas recevoir ces lignes.

drop policy if exists admin_notices_select on public.admin_notices;
create policy admin_notices_select on public.admin_notices
  for select to authenticated
  using (public.is_admin());

drop policy if exists admin_notice_reads_select on public.admin_notice_reads;
create policy admin_notice_reads_select on public.admin_notice_reads
  for select to authenticated
  using (user_id = auth.uid() and public.is_admin());

revoke insert, update, delete on table public.admin_notices from authenticated;
revoke insert, update, delete on table public.admin_notice_reads from authenticated;

do $$
begin
  if exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'admin_notices'
  ) then
    alter publication supabase_realtime drop table public.admin_notices;
  end if;
end $$;
