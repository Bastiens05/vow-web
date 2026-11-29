-- Replayable. Not applied yet.
-- The couple or the DJ may move a song to another moment.
-- No other column can be updated.

grant update (moment) on table public.wedding_songs to authenticated;

drop policy if exists wedding_songs_update on public.wedding_songs;
create policy wedding_songs_update on public.wedding_songs
  for update to authenticated
  using (public.can_read_wedding_songs(wedding_id))
  with check (public.can_read_wedding_songs(wedding_id));
