-- E-mails devis / message pour un couple invité sans compte.
-- Fichier de migration seulement : ne pas appliquer depuis cette PR.

alter table public.mail_outbox drop constraint if exists mail_outbox_kind;
alter table public.mail_outbox
  add constraint mail_outbox_kind check (
    kind in ('lead', 'reminder', 'deposit', 'appointment', 'quote', 'message')
  );

alter table public.mail_outbox
  add column if not exists idempotency_key text;

create unique index if not exists mail_outbox_idempotency_key_idx
  on public.mail_outbox (idempotency_key)
  where idempotency_key is not null;

alter table public.notification_deliveries
  alter column user_id drop not null;

alter table public.notification_deliveries
  add column if not exists recipient_email text;

create unique index if not exists notification_deliveries_invite_email_idx
  on public.notification_deliveries (recipient_email, event_type, event_key, channel)
  where user_id is null and recipient_email is not null;
