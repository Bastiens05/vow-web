-- Index pour les webhooks Resend : mise à jour de notification_deliveries
-- par provider_message_id (delivered / bounced / complained).
-- Fichier de migration seulement : ne pas appliquer depuis cette PR.

create index if not exists notification_deliveries_provider_message_id_idx
  on public.notification_deliveries (provider_message_id)
  where provider_message_id is not null;
