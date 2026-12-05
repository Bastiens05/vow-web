-- Not applied. Bastien reviews this before it touches production.
-- A message with vendor_user_id null is the shared « Équipe du mariage » thread.
-- Private threads stay one vendor_user_id per couple ↔ vendor exchange.
-- Quotes, contracts, deposits and 1-to-1 messages are unchanged.

drop policy if exists messages_select on public.messages;
create policy messages_select on public.messages
  for select to authenticated
  using (
    (
      vendor_user_id is null
      and (
        public.is_wedding_couple(wedding_id)
        or public.is_wedding_vendor(wedding_id)
        or public.is_wedding_staff(wedding_id)
      )
    )
    or public.is_wedding_couple(wedding_id)
    or (
      vendor_user_id = auth.uid()
      and (public.is_wedding_vendor(wedding_id) or public.is_wedding_staff(wedding_id))
    )
  );

drop policy if exists messages_insert on public.messages;
create policy messages_insert on public.messages
  for insert to authenticated
  with check (
    author_id = auth.uid()
    and (
      (
        vendor_user_id is null
        and (
          public.is_wedding_couple(wedding_id)
          or public.is_wedding_vendor(wedding_id)
          or public.is_wedding_staff(wedding_id)
        )
      )
      or (
        vendor_user_id is not null
        and (
          (
            public.is_wedding_couple(wedding_id)
            and exists (
              select 1 from public.wedding_members host
              where host.wedding_id = messages.wedding_id
                and host.user_id = vendor_user_id
                and host.member_role = 'vendor'
            )
          )
          or (
            vendor_user_id = auth.uid()
            and (public.is_wedding_vendor(wedding_id) or public.is_wedding_staff(wedding_id))
          )
        )
      )
    )
  );
