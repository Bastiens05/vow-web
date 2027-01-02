-- Traces d'e-mail pour un couple invité sans compte, documents et invitations.
-- Additive et idempotente, sauf : user_id devient nullable (nécessaire pour
-- enregistrer une livraison sans compte) et le CHECK des kinds d'outbox est
-- recréé pour ajouter document et invitation.
-- Fichier seulement : ne pas appliquer depuis cette PR.

alter table public.notification_deliveries
  alter column user_id drop not null;

alter table public.mail_outbox drop constraint if exists mail_outbox_kind;
alter table public.mail_outbox
  add constraint mail_outbox_kind check (
    kind in ('lead', 'reminder', 'deposit', 'appointment', 'quote', 'message', 'document', 'invitation')
  );
