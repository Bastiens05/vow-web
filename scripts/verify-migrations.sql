-- Vérifications à lancer après chaque migration. Lecture seule. Ne pas appliquer les migrations depuis ce fichier.

-- Après 20261231220000_optouts_reviews_moderation.sql
select relname, relrowsecurity from pg_class where relname in ('marketing_optouts', 'reviews');

-- Après 20261231230000_notifications_private.sql
-- La fuite est fermée si recipient_user_id existe, si la policy ne lit que le destinataire,
-- et si messages_notify n'écrit plus le texte du message.
select column_name from information_schema.columns where table_name = 'wedding_notifications' and column_name = 'recipient_user_id';
select policyname, qual from pg_policies where tablename = 'wedding_notifications';
select pg_get_functiondef('public.messages_notify()'::regprocedure);
select count(*) as notifications_sans_destinataire from public.wedding_notifications where recipient_user_id is null;
select count(*) as extraits_de_message from public.wedding_notifications where kind = 'message' and body is distinct from 'Nouveau message';

-- Après 20261231233000_couple_gallery_and_proofs.sql
select relname, relrowsecurity from pg_class where relname in ('gallery_settings', 'gallery_locks', 'gallery_selections', 'privacy_requests');

-- Après 20270101090000_rsvp_health_consent.sql
select proname from pg_proc where proname in ('submit_rsvp', 'rsvp_health_ready');

-- Après 20270101100000_gallery_photographer_only.sql
select pg_get_functiondef('public.can_manage_gallery(uuid)'::regprocedure);

-- Après 20270101120000_vendor_agent_names.sql
select relname, relrowsecurity from pg_class where relname = 'vendor_agent_names';
select policyname, qual from pg_policies where tablename = 'vendor_agent_names';

-- Après 20270101130000_ai_monthly_budget.sql
select relname, relrowsecurity from pg_class where relname = 'ai_monthly_budget';
select proname from pg_proc where proname = 'consume_ai_budget';

-- Après 20270101170000_rdv_team_options.sql
select relname, relrowsecurity from pg_class where relname in ('vendor_rdv_answers', 'vendor_offer_options');
select policyname from pg_policies where tablename in ('vendor_rdv_answers', 'vendor_offer_options');
select column_name from information_schema.columns where table_name = 'messages' and column_name in ('channel', 'attachment_path');
-- Chaque option encore stockée dans vendor_offers doit avoir une copie. Le compte d'origine reste inchangé.
select
  (select count(*) from public.vendor_offers where description like '__ringlink_option__%') as options_origine,
  (select count(*) from public.vendor_offer_options) as options_copiees,
  (
    select count(*)
    from public.vendor_offers o
    where o.description like '__ringlink_option__%'
      and not exists (
        select 1
        from public.vendor_offer_options n
        where n.vendor_id = o.vendor_id
          and n.title = o.title
          and n.price_cents = coalesce(o.price_cents, 0)
          and n.sort_order = o.sort_order
      )
  ) as options_manquantes;

-- Contrôle RLS général : aucune table publique sans RLS.
select c.relname
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity;
