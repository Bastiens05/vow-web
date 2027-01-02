-- Proof that a lifecycle warning was accepted by the mail provider.
-- Do not apply from the app deploy. Bastien applies this separately.
alter table public.notification_deliveries
  add column if not exists provider_message_id text;
