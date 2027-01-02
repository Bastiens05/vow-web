# Ringlink : tronc commun et modules métier

## Périmètre et synthèse

Audit en lecture seule du 2 janvier 2027. Code : branche `main` de `Bastiens05/vow-web`, commit `99c3cff` (« E-mails de notification (PR 110) »). Base : schéma public actuel du projet Supabase `hwrcmkvfuytviixqibzo`, lu via le connecteur. Les PR non fusionnées ne sont pas incluses. Aucune donnée utilisateur n'a été lue.

**Le modèle de données est en grande partie déjà commun ; ce sont surtout les écrans récents qui supposent un photographe.** Les tables sont nommées autour de `vendor_id` et `wedding_id`, et il existe déjà un premier découpage par métier (questions, champs pratiques, modèles de documents et de déroulé).

| Inventaire | Total | Commun | À généraliser | Spécifique photo | Autre métier | Transverse | Commun, périmètre photo* | Tronc total, périmètre photo* |
|---|---|---|---|---|---|---|---|---|
| Pages | 97 | 56 | 21 | 9 | 3 | 8 | 65 % | 90 % |
| Routes API et rappel d’authentification | 44 | 24 | 5 | 15 | 0 | 0 | 55 % | 66 % |
| Toutes les routes | 141 | 80 | 26 | 24 | 3 | 8 | 62 % | 82 % |
| Tables Supabase | 153 | 123 | 7 | 14 | 4 | 5 | 85 % | 90 % |
| Fichiers d’actions serveur | 40 | 30 | 7 | 3 | 0 | 0 | 75 % | 92 % |
| Actions serveur exportées | 184 | 146 | 26 | 12 | 0 | 0 | 79 % | 93 % |

\* Pourcentages calculés sur le sous-ensemble Commun + À généraliser + Spécifique photo. Tronc total = Commun + À généraliser.

Légende :
- **Commun** : tronc commun, déjà générique, réutilisable tel quel.
- **À généraliser** : fonction commune aujourd'hui marquée par le vocabulaire ou la logique photo.
- **Spécifique photo** : à conserver comme module du photographe.
- **Autre métier existant** et **Transverse** (site public, administration, pages légales) sont ajoutées pour classer 100 % des éléments sans fausser les trois catégories demandées.
- Une fonction mixte est classée « À généraliser » lorsque son socle sert à tous les métiers.
- Efforts : **S** = moins d'un jour ; **M** = 1 à 3 jours ; **L** = 4 à 8 jours. Jours-personne indicatifs.

Principe recommandé : **ne pas copier-coller l'espace photographe**. Les autres métiers doivent appeler exactement les mêmes composants, actions serveur et tables. Une correction faite une fois profite alors à tous. Copier le code recréerait autant de versions à maintenir que de métiers.

## 1. Inventaire

### 1.1 Fonctions à généraliser

Les chemins de pages sont abrégés : `/mariage/[id]/jour` désigne `src/app/(chrome)/mariage/[id]/jour/page.tsx`. Les autres chemins sont relatifs à la racine du dépôt.

| # | Fonction | Constat actuel | Modification concrète | Effort |
|---|---|---|---|---|
| 1 | Accueil prestataire et raccourcis | `src/components/wedding/vendor-home-screen.tsx` affiche pour tous le raccourci « Galerie » et la rubrique « Livraison » (détail par défaut « Galeries »). Une ancienne définition, `src/lib/domain/vendor-space.ts`, varie bien selon le métier, mais `vendorHomeModel` n'est utilisé que dans ce fichier. | Faire varier les deux listes selon le métier. Garder 5 raccourcis et 4 rubriques : Mariages, Devis & factures, Messages, Agenda, puis le module principal du métier. Pour les autres métiers, remplacer « Livraison » par « Suivi de prestation ». Mettre à jour `src/server/vendor-desk.ts` et `src/app/(chrome)/espace/page.tsx`. | S |
| 2 | Fiche mariage et onglets | `src/lib/domain/wedding-tabs.ts` impose 8 onglets : Aperçu, Devis & factures, Documents, Planning du jour J, Repérage, Galerie & livraison, Messages, Équipe. `src/components/wedding/vendor-wedding-fiche.tsx` contient un bouton « Livrer » vers la galerie. L'aperçu (`src/components/wedding/vendor-wedding-overview.tsx`) affiche toujours l'autorisation de publication des photos. | Transmettre le métier depuis `src/app/(chrome)/mariage/[id]/layout.tsx` à la fiche et à `src/components/wedding/wedding-tabs.tsx`. Garder les 6 onglets communs et insérer les onglets du métier. Adapter les prochaines étapes de `src/server/vendor-desk.ts` (« Confirmer le repérage », « Brief du second shooter ») et la vue Repérages de `src/app/(chrome)/mariages/page.tsx`. | M |
| 3 | Jour J | `src/app/(chrome)/mariage/[id]/jour/page.tsx` affiche à tout prestataire une liste fixe « Photos à prendre », « Heure dorée », un lien vers le repérage et une section « Second shooter ». Le rôle par défaut d'un renfort est « Second shooter ». | Extraire les blocs photo en composant, injecté seulement pour les métiers concernés. Chaque métier fournit sa liste de contrôle du jour. Rôle par défaut des autres métiers : « Assistant » ou « Renfort ». Conserver le déroulé, les contacts, les adresses et le mode hors connexion. | S/M |
| 4 | Livraisons | `src/app/(chrome)/livraisons/page.tsx` déduit l'avancement de la galerie (Sélection, Tri, Retouche, bon à tirer). Les politiques de `deliveries` et `delivery_files` passent par `can_manage_gallery`, réservé au photographe. En revanche, `delivery_tracks` est déjà liée à chaque prestataire et `src/lib/domain/delivery.ts` prévoit des étapes génériques. | Garder l'écran photo tel quel pour le photographe. Pour les autres métiers, afficher et modifier `delivery_tracks` avec les étapes du métier (DJ : préparation musicale, validation, installation, prestation terminée ; traiteur : menu validé, couverts arrêtés, installation, service terminé). Si d'autres métiers doivent déposer des fichiers, ajouter un dépôt générique plutôt qu'élargir les droits actuels de la galerie. | L |
| 5 | Devis et options par défaut | `src/lib/domain/offer-options.ts` définit `DEFAULT_OFFER_OPTIONS` : album 30 × 30 (650 €), page d'album (24 €), coffret de tirages (320 €). `src/server/offer-catalog.ts` les renvoie à tout prestataire sans options enregistrées. Seuls les exemples de titre varient selon le métier (`offerExample`, `src/lib/domain/trades.ts`). | Charger le métier dans `loadVendorCatalog` et choisir les options correspondantes. Pour les autres métiers, proposer des intitulés sans prix imposé ou une liste vide. Ne pas réécrire les options déjà enregistrées par un prestataire. Ajouter des unités de ligne (forfait, heure, par couvert, par adulte, par enfant, location de matériel) et une quantité. Adapter l'aperçu `src/lib/domain/quote-preview.ts` et `src/app/api/quotes/apercu/pdf/route.ts`. | M |
| 6 | Clauses des devis et factures PDF | `src/app/api/quotes/[id]/pdf/route.ts` et `src/app/api/invoices/[id]/pdf/route.ts` insèrent une clause de droits d'auteur sur les photographies. La facture cherche « album » dans le titre pour ajouter « fourniture d'un album ». | Extraire les clauses par métier. Photographe : texte actuel inchangé. Vidéaste : droits sur le film. DJ : enregistrement musical et mentions à valider. Traiteur : date limite des couverts, allergènes, produits frais. Fleuriste : composition et installation. Ne modifier aucun document déjà émis ou signé ; faire relire les nouvelles clauses. | M |
| 7 | Agent et assistant IA | `src/server/actions/lead-draft.ts` commence par « Tu prépares un brouillon pour un photographe. ». `src/server/agent-context.ts` n'indique pas le métier. `src/server/assistant.ts` connaît le métier et les fiches photos/invités, sans données musicales. `src/lib/domain/agent-preview.ts` et `src/lib/domain/agent-work.ts` prévoient des actions « galerie », en partie filtrées. | Ajouter le métier, son vocabulaire et des exemples de questions dans les contextes et les prompts : `src/server/agent-context.ts`, `src/app/api/agent/chat/route.ts`, `src/server/assistant.ts`, `src/lib/domain/agent-assistants.ts`, `src/components/studio/agent-workspace.tsx`. Chaque module fournit un résumé limité aux données autorisées. Conserver les règles communes : brouillons seulement, validation avant envoi. Exclure du contexte IA les détails nominatifs d'allergies. | M |
| 8 | Premier rendez-vous | `src/app/(chrome)/premier-rdv/page.tsx` contient des questions sur la durée de prise de vue, l'album, le second photographe et le budget photo. Les réponses sont stockées par `question_index` dans `vendor_rdv_answers` ; `src/server/actions/rdv.ts` lit directement les questions 1, 2, 4, 5 et 6 pour créer le mariage. | Garder fixes les index des premières questions communes et définir les questions suivantes par métier. À terme, utiliser des identifiants stables. Ajouter les questions DJ (styles, horaires, matériel) et traiteur (couverts, type de service, régimes). Brancher aussi `src/components/rdv/rdv-extras.tsx` et `src/server/rdv-answers.ts` si nécessaire. | M |
| 9 | Réglages et import | `src/app/(chrome)/reglages/page.tsx` présente « Mes produits » comme « Albums, tirages, coffrets », et l'équipe comme « Équipe et second shooter ». `src/app/(chrome)/reglages/import/page.tsx` propose Pixieset et un import de photos en zip. L'exclusion du droit de rétractation porte sur l'album personnalisé dans `src/components/settings/reglages-forms.tsx`. | Choisir les libellés selon le métier. Conserver l'import CSV pour tous (`src/app/api/import/clients/route.ts`) et réserver Pixieset et le zip photo au module photo. Garder `album_exclusion` et n'étendre l'exclusion qu'après validation juridique. Fichiers associés : `src/lib/domain/document-settings.ts`, `src/server/actions/settings.ts`. | S/M |
| 10 | Renforts / second shooter | `crew_members`, `crew_assignments`, `/equipe-volante` et `src/lib/domain/crew.ts` (15 personnes maximum, tarifs horaire ou journalier) sont génériques. La page `src/app/(chrome)/mariage/[id]/second-shooter/page.tsx` parle de « Second shooter » et affiche « Sous-traitance · photographe indépendante ». | Réutiliser la même page pour les renforts : DJ remplaçant ou technicien son, commis, serveur, assistant fleuriste. Conserver l'URL photo actuelle et ajouter un alias générique `/mariage/[id]/renforts`. La liste des renforts affichée est à étendre, car la page actuelle se concentre sur le premier membre. | S/M |
| 11 | Calcul du prix de revient | `vendor_price_inputs` contient `variable_album_cents` et `variable_lab_cents`, affichés « Album » et « Labo ». | Changer seulement les libellés : DJ « Location de matériel » / « Technicien », traiteur « Denrées » / « Location de vaisselle ». Ajouter une colonne JSON facultative pour des coûts libres si besoin. Fichiers : `src/components/settings/true-price-calculator.tsx`, `src/lib/domain/true-price.ts`, `src/server/actions/true-price.ts`. | S |
| 12 | Marketing et autorisations | `src/components/marketing/publication-suggestions.tsx` ne propose que des photos de `gallery_photos`. `/mariage/[id]/autorisations` et `photo_publication_choices` sont centrés sur les photos. | Pour les autres métiers, proposer les images de la vitrine (`vendor_photos`) et les contenus autorisés par le couple. Ajouter un type de contenu et des textes d'autorisation adaptés (image du lieu, plat, film, enregistrement), en conservant les preuves et les retraits existants. Fichiers : `src/lib/domain/photo-publication.ts`, `src/server/actions/photo-auth.ts`, `src/server/actions/ai-settings.ts`, `src/components/settings/ai-settings-form.tsx`. | M |
| 13 | Espace couple | `src/components/wedding/couple-home-screen.tsx` affiche toujours « Galerie ». La bulle d'un prestataire (`src/app/(chrome)/mariage/[id]/bulle/[vendorId]/page.tsx`) et `src/components/wedding/vendor-dossier.tsx` ne savent afficher que les photos de groupe ou les invités ; la musique n'y figure pas comme bloc dédié. | Construire les widgets du couple à partir des prestataires réellement présents sur le mariage. Afficher un widget par prestataire et par module dans l'accueil et dans sa bulle. Limiter le nombre de widgets visibles, avec un menu « Plus », pour respecter l'affichage sans défilement. Mettre aussi à jour `src/app/(chrome)/mariage/[id]/documents/page.tsx` et `src/server/data.ts`. | M |
| 14 | Inscription et valeurs par défaut | Plusieurs formulaires préremplissent « photographe » : `src/app/(chrome)/bienvenue/welcome-form.tsx`, `src/components/admin/tester-offer-form.tsx`, `src/server/actions/tester-grants.ts`, ainsi que la colonne `tester_grants.trade` et la fonction SQL `create_tester_grant`. | Demander un choix explicite, ou utiliser la liste issue du registre. Ne pas modifier les comptes existants. | S |
| 15 | Abonnements et textes transverses | Les offres parlent de stockage « pour les galeries » et de « second shooter » gratuit. Quelques aides citent le photographe. | Fournir un libellé de stockage adapté (« espace de fichiers » pour les autres métiers) dans `src/lib/domain/plans.ts`, `src/components/auth/auth-flow.tsx`, `src/app/(chrome)/abonnement/page.tsx`, `src/components/marketing/pricing.tsx`. Adapter l'exemple de `src/components/studio/urssaf-board.tsx` : le régime fiscal reste déclaratif et indépendant du métier. Mettre à jour les e-mails génériques de fin d'essai dans `src/lib/domain/notification-emails.ts`. | S |
| 16 | Aperçus de démonstration | `src/app/(chrome)/apercu/documents/page.tsx`, `src/app/(chrome)/apercu/exemple/[screen]/page.tsx` et `src/app/(chrome)/apercu/offres/page.tsx` sont des exemples de photographes. | Ajouter un paramètre métier facultatif, avec le photographe comme valeur par défaut, et un jeu de données par métier. La page d'accueil publique (`src/components/marketing/landing.tsx`) peut rester en l'état tant que le photographe est le premier métier ouvert. | S |

Le composant `src/components/wedding/vendor-wedding-home-screen.tsx` contient aussi des liens photo fixes, mais aucun autre fichier non test ne semble l'importer : le laisser de côté ou le supprimer plus tard, séparément.

### 1.2 Socle spécifique photo à isoler

- **Galerie privée** : import JPG/PNG (40 Mo maximum), ordre des photos, favoris, partage avec les invités, téléchargements, visages et consentements. Code : `src/components/wedding/gallery-studio.tsx`, `src/components/wedding/couple-gallery.tsx`, `src/server/gallery-catalog.ts`, `src/server/gallery-state.ts`, `src/server/gallery-guest.ts`, `src/server/actions/gallery.ts`, `src/lib/gallery/`, `src/lib/gallery-storage/`.
- **Sélection et album** : `/mariage/[id]/selection`, `/mariage/[id]/album`, `/mariage/[id]/livraison`.
- **Photos de groupe et liste de prises** : `photo_groups`, `shot_items`, `src/server/actions/photo-call.ts`, en partie dans `src/server/actions/sheets.ts`.
- **Repérage** : `venue_scout_notes` enregistre la lumière du matin et l'heure dorée. Une seule ligne par mariage, modifiable en base par tout prestataire membre. Les autres métiers utilisent plutôt la fiche technique commune (accès, électricité, stationnement). Un vidéaste peut réutiliser le repérage si on le lui ouvre.

Le stockage de fichiers, les liens signés et les exports ZIP sont une infrastructure réutilisable ; cela n'oblige pas à réutiliser l'écran de galerie. La vitrine publique (`vendor_photos`) est, elle, commune à tous les métiers.

### 1.3 Toutes les pages et routes

Les pages sont sous `src/app/(chrome)/` ou, pour les textes légaux, `src/app/(legal)/`, dans un fichier `page.tsx`. Les routes `/api` et `/auth` sont des fichiers `route.ts`. Les éléments destinés surtout au couple sont inclus lorsqu’ils appartiennent au même espace partagé.

**Tronc commun (80)**

| Fonction | Éléments |
|---|---|
| Compte, connexion et sécurité | `/auth/callback`, `/auth/confirm`, `/connexion`, `/inscription`, `/mot-de-passe-oublie`, `/mot-de-passe`, `/compte`, `/api/compte/export`, `/api/compte/suppression`, `/invitation/[token]`, `/equipe/[token]` |
| Prospects, mariages et invitations | `/demandes`, `/demande/[slug]`, `/espace/mariages/nouveau`, `/mariage/[id]/inviter`, `/mariage/[id]/equipe` |
| Messagerie et notifications | `/messages`, `/mariage/[id]/messages`, `/nouveautes`, `/alertes`, `/api/push/subscribe`, `/desabonnement/[token]`, `/desabonnement/marketing/[token]`, `/api/webhooks/resend` |
| Documents, coffres et signatures | `/coffre-fort`, `/dossier-pro`, `/mariage/[id]/coffre`, `/api/documents/[id]`, `/api/documents/[id]/certificate` |
| Devis, factures et finances | `/devis`, `/dossiers`, `/mariage/[id]/devis`, `/api/invoices/[id]/facturx`, `/tresorerie`, `/comptabilite`, `/urssaf`, `/mariage/[id]/budget` |
| Import de clients | `/api/import/clients` |
| Agenda et rendez-vous | `/espace/rendez-vous`, `/mariage/[id]/rdv`, `/p/[slug]/rdv`, `/api/calendar/[token]`, `/api/calendar/appointment/[token]` |
| Vitrine, avis et recommandations | `/espace/profil`, `/p/[slug]`, `/mes-references`, `/avis`, `/mariage/[id]/avis`, `/r/[token]`, `/relances` |
| Comptes confiés à l’agent | `/agent/comptes` |
| Planning, météo et lieu | `/mariage/[id]/planning`, `/mariage/[id]/deroulement`, `/mariage/[id]/carte`, `/mariage/[id]/pluie`, `/mariage/[id]/besoins`, `/mariage/[id]/technique`, `/api/weddings/[id]/besoins`, `/api/address` |
| Brief et briefing | `/mariage/[id]/brief`, `/mariage/[id]/briefing` |
| Pratique et questionnaires déjà paramétrés par métier | `/mariage/[id]/pratique`, `/mariage/[id]/questions` |
| Liste des prestataires | `/mariage/[id]/bulles` |
| Renforts et sous-traitance | `/equipe-volante` |
| Invités, RSVP, tables et site du mariage (surtout côté couple) | `/mariage/[id]/rsvp`, `/rsvp/[token]`, `/mariage/[id]/tables`, `/mariage/[id]/site`, `/m/[slug]` |
| Facturation Ringlink | `/api/stripe/webhook` |
| Tâches planifiées | `/api/cron/anniversaries`, `/api/cron/briefs`, `/api/cron/cashflow`, `/api/cron/deliveries`, `/api/cron/deposits`, `/api/cron/reminders`, `/api/cron/trial`, `/api/cron/weather` |
| Registre des données personnelles | `/api/compte/registre` |

**Tronc commun mais à généraliser (26)**

| Fonction | Éléments |
|---|---|
| Choix du métier à l’accueil et valeurs par défaut | `/bienvenue` |
| Accueil et fiche mariage | `/espace`, `/mariages`, `/mariage/[id]` |
| Documents avec blocs métier | `/mariage/[id]/documents` |
| PDF et aperçus contenant des clauses ou exemples photo | `/api/invoices/[id]/pdf`, `/api/quotes/[id]/pdf`, `/api/quotes/apercu/pdf`, `/apercu/devis` |
| Réglages, coûts et premier rendez-vous | `/reglages`, `/reglages/import` |
| Premier rendez-vous guidé | `/premier-rdv` |
| Marketing et autorisations de publication | `/marketing`, `/mariage/[id]/autorisations` |
| Assistant IA | `/agent`, `/api/agent/chat`, `/api/assistant` |
| Jour J | `/mariage/[id]/jour` |
| Bulles prestataires de l’espace couple | `/mariage/[id]/bulle/[vendorId]` |
| Fiche du renfort, libellée second shooter | `/mariage/[id]/second-shooter` |
| Suivi des livraisons dépendant de la galerie | `/livraisons` |
| Abonnement présenté en vocabulaire photo | `/abonnement`, `/tarifs` |
| Aperçus et démonstrations figés sur le photographe | `/apercu/documents`, `/apercu/exemple/[screen]`, `/apercu/offres` |

**Spécifique photo (24)**

| Fonction | Éléments |
|---|---|
| Repérage et lumière | `/mariage/[id]/reperage` |
| Galerie, sélection, album et accès invités | `/galerie`, `/galerie/[token]`, `/galerie/[token]/invitation`, `/galerie/import`, `/mariage/[id]/galerie`, `/mariage/[id]/album`, `/mariage/[id]/selection`, `/mariage/[id]/livraison`, `/api/galerie/bulles`, `/api/galerie/complete`, `/api/galerie/creer`, `/api/galerie/favori`, `/api/galerie/invite-acces`, `/api/galerie/invite-consent`, `/api/galerie/invite`, `/api/galerie/local`, `/api/galerie/ordre`, `/api/galerie/photo/[id]`, `/api/galerie/presign`, `/api/galerie/reglages`, `/api/import/photos`, `/api/mariage/[id]/galerie`, `/api/deliveries/[id]` |

**Autre métier existant (3)**

| Fonction | Éléments |
|---|---|
| DJ : musique | `/musique` |
| Traiteur : invités et régimes | `/invites` |
| Fleuriste : compositions | `/fleurs` |

**Transverse (8)**

| Fonction | Éléments |
|---|---|
| Site public, administration ou pages légales | `/`, `/admin`, `/contact`, `/cgu`, `/cgv`, `/confidentialite`, `/mentions-legales`, `/sous-traitance` |

### 1.4 Toutes les tables Supabase

Toutes les tables ci-dessous ont la sécurité au niveau des lignes (RLS) activée. Classer une table comme commune signifie que sa structure sert à tous les métiers ; certaines colonnes peuvent seulement changer de libellé.

**Tronc commun (123)**

| Fonction | Éléments |
|---|---|
| Identité, profils et mariages | `profiles`, `weddings`, `wedding_members`, `invitations`, `vendor_profiles`, `vendor_members`, `vendor_team_invites` |
| Vitrine et catalogue | `vendor_offers`, `vendor_offer_options_state`, `vendor_photos` |
| Prospects et relances | `leads`, `anniversary_queue`, `anniversary_templates`, `marketing_optouts`, `reminders` |
| Messages et notifications | `messages`, `message_reads`, `mail_outbox`, `notification_deliveries`, `notification_preferences`, `notification_reads`, `wedding_notifications`, `push_subscriptions` |
| Documents et signatures | `bubble_documents`, `document_shares`, `documents`, `signature_requests`, `vault_items`, `vault_shares`, `vendor_document_templates`, `vendor_credentials`, `credential_links`, `credential_shares`, `wedding_document_requests`, `vendor_vault_files`, `vendor_vault_shares`, `vendor_vault_versions` |
| Devis, factures et paiements | `billing_documents`, `billing_sequences`, `deposits`, `invoice_payments`, `invoices`, `payment_installments`, `quotes`, `quote_intakes`, `vendor_billing_identity`, `vendor_invoice_counters`, `pennylane_archives` |
| Comptabilité et fiscalité | `cash_notices`, `cashflow_snapshots`, `vendor_activity`, `vendor_cash_settings`, `wedding_time_entries` |
| Abonnement Ringlink | `vendor_billing`, `comp_plan_emails`, `grant_notices`, `trial_lifecycle_sends`, `vendor_referral_codes`, `vendor_referrals` |
| Agenda | `appointments`, `availability_rules`, `calendar_feeds` |
| Planning et jour J | `timeline_assignees`, `timeline_comments`, `timeline_personal_shifts`, `timeline_ready`, `timeline_slots`, `timeline_suggestions`, `timeline_templates`, `rain_plans`, `rain_slots`, `rain_stops`, `weather_checks`, `weather_settings`, `wedding_places`, `wedding_stops`, `wedding_tasks`, `circle_confirmations` |
| Informations pratiques, questionnaires et briefs | `wedding_practical`, `wedding_profile`, `wedding_shared_facts`, `profile_field_access`, `questionnaires`, `questionnaire_items`, `questionnaire_drafts`, `brief_sends`, `briefing_listens`, `vendor_brief_notes`, `wedding_briefings`, `vendor_quick_replies` |
| Équipe et renforts | `crew_assignments`, `crew_members` |
| Fiche technique du lieu | `tech_issues`, `tech_templates`, `technical_needs`, `venue_capabilities`, `venue_limits`, `wedding_tech` |
| Suivi de livraison par étapes | `delivery_tracks` |
| Invités, RSVP et tables | `guest_diets`, `guest_families`, `guest_family_members`, `guests`, `rsvp_answers`, `rsvp_pages`, `seating_assignments`, `seating_tables` |
| Budget et site du couple | `budget_deposits`, `budget_lines`, `budget_posts`, `wedding_budgets`, `wedding_sites` |
| Avis et recommandations | `proven_references`, `recommendation_events`, `recommendations`, `reviews` |
| IA | `ai_monthly_budget`, `assistant_usage`, `vendor_agent_names`, `vendor_ai_settings`, `vendor_ai_settings_history` |
| Données personnelles et stockage | `privacy_requests`, `storage_relocations` |

**Tronc commun mais à généraliser (7)**

| Fonction | Éléments |
|---|---|
| Options par défaut du catalogue | `vendor_offer_options` |
| Calcul du prix de revient | `vendor_price_inputs` |
| Accès testeurs, métier par défaut | `tester_grants` |
| Réponses du premier rendez-vous indexées par position | `vendor_rdv_answers` |
| Livraisons : fichiers réservés à la galerie | `deliveries`, `delivery_files` |
| Autorisations de publication | `photo_publication_choices` |

**Spécifique photo (14)**

| Fonction | Éléments |
|---|---|
| Galeries, sélections et visages | `gallery_downloads`, `gallery_face_access_log`, `gallery_face_consents`, `gallery_face_designations`, `gallery_locks`, `gallery_photos`, `gallery_proofs`, `gallery_selection_items`, `gallery_selections`, `gallery_settings`, `photo_groups`, `shot_items` |
| Repérage photo | `venue_scout_notes` |
| Exclusions de publication photo | `photo_publication_exclusions` |

**Autre métier existant (4)**

| Fonction | Éléments |
|---|---|
| Musique (DJ) | `wedding_music`, `wedding_songs` |
| Coiffure et maquillage | `beauty_plans`, `beauty_slots` |

**Transverse (5)**

| Fonction | Éléments |
|---|---|
| Administration | `admin_emails`, `admin_notice_reads`, `admin_notices`, `admin_purge_log`, `admins` |

### 1.5 Toutes les actions serveur

Fichiers de `src/server/actions/`. Les actions locales aux pages rappellent ces fonctions : `draftLeadReply` dans /demandes, et des actions de galerie dans /mariage/[id]/album, /selection, /livraison et `src/components/wedding/couple-share-settings.tsx`.

| Fichier | Classement | Actions exportées |
|---|---|---|
| `account.ts` | Tronc commun | `saveAccountName`, `saveNotificationPrefs`, `recordMarketingOptout`, `clearMarketingOptout`, `changePassword`, `closeOtherSessions`, `saveBusinessBasics`, `createCoupleWedding` |
| `activity.ts` | Tronc commun | `saveVendorActivity` |
| `agent-drafts.ts` | Tronc commun | `decideAgentDraft` |
| `agent-names.ts` | Tronc commun | `renameAgentAssistantState`, `renameAgentAssistant` |
| `ai-settings.ts` | Tronc commun mais à généraliser | `saveAiSettings`, `savePhotoPublish` |
| `assistant.ts` | Tronc commun | `applyProposedProgramme`, `applyBudgetSplit`, `applySuggestedChecklist` |
| `auth.ts` | Tronc commun | `signIn`, `signUp`, `sendMagicLink`, `requestEmailCode`, `verifyEmailCode`, `startOAuth`, `completeVendor`, `requestPasswordReset`, `setNewPassword`, `preparePhoneFactor`, `signOut` |
| `billing.ts` | Tronc commun | `chooseVendorPlan`, `startPaymentSetup`, `startSubscriptionCheckout`, `openBillingPortal` |
| `budget.ts` | Tronc commun | `saveBudgetTotal`, `saveBudgetLine`, `removeBudgetLine` |
| `client-documents.ts` | Tronc commun | `createClientDocument`, `addSuggestedDocument`, `updateClientDocument`, `deleteClientDocument`, `moveClientDocument`, `addWeddingDocumentRequest`, `submitDocumentRequest`, `documentRequestFileUrl`, `reviewDocumentRequest` |
| `day.ts` | Tronc commun | `shiftSlot`, `undoShift`, `sendDayAlert`, `markAlertsRead`, `savePushSubscription` |
| `daypack.ts` | Tronc commun | `applyQuestionTemplate`, `sendQuestionnaire`, `saveAnswers`, `addStop`, `saveSharePrefs` |
| `gallery.ts` | Spécifique photo | `setVendorShareConsent`, `markDeliverySeen`, `toggleGalleryLock`, `setGuestMoments`, `toggleSelectionPhoto`, `commentSelectionPhoto`, `validateSelection`, `approveAlbumPrint`, `reopenSelection`, `sendPhotosToVendors` |
| `lead-draft.ts` | Tronc commun mais à généraliser | `draftLeadReply` |
| `leads.ts` | Tronc commun | `submitQuote`, `createManualLead`, `setLeadStatus`, `createWeddingFromLead` |
| `ledger.ts` | Tronc commun | `createQuote`, `setQuoteStatus`, `remindQuote`, `respondToQuote`, `setAgreedPrice`, `invoiceQuote`, `issueQuoteDocument`, `markInvoicePaid`, `recordPayment`, `saveBillingIdentity`, `createDeposit`, `payDeposit`, `submitReview`, `flagReview`, `decideReview` |
| `messages.ts` | Tronc commun | `markThreadRead` |
| `pennylane.ts` | Tronc commun | `importPennylane`, `saveNextInvoiceNumber` |
| `photo-auth.ts` | Tronc commun mais à généraliser | `savePhotoChoice` |
| `photo-call.ts` | Spécifique photo | `callNextGroup` |
| `profile.ts` | Tronc commun | `saveWeddingProfile` |
| `programme.ts` | Tronc commun | `duplicateRainProgramme`, `chooseDayVersion`, `updateRainSlot`, `resetProgramme`, `restoreProgramme` |
| `quotes.ts` | Tronc commun | `startQuoteIntake`, `confirmQuoteInvite` |
| `rdv.ts` | Tronc commun mais à généraliser | `savePremierRdvAnswer`, `savePremierRdvStep`, `finishPremierRdv` |
| `referral.ts` | Tronc commun | `ensureReferralCode` |
| `relay.ts` | Tronc commun | `assignStep`, `markReady`, `toggleRain`, `addRainStop`, `addRainSlot`, `saveNeeds`, `saveVenueLimit`, `saveWeather`, `recommendVendor` |
| `scout.ts` | Spécifique photo | `saveScoutNotes` |
| `settings.ts` | Tronc commun mais à généraliser | `choosePlan`, `saveCompanyProfile`, `saveDocumentPrefs`, `saveNotifyPrefs`, `saveNotifyPrefsState`, `saveOfferState`, `saveOffer`, `saveFormulesState`, `saveFormules`, `saveOfferVat`, `savePaymentPrefsState`, `savePaymentPrefs`, `cancelSoon` |
| `sheets.ts` | Tronc commun | `savePractical`, `addPhotoGroup`, `deletePhotoGroup`, `setHealthConsent`, `addGuest`, `saveMusic`, `deleteGuest` — Mixte : addPhotoGroup et deletePhotoGroup sont spécifiques photo ; addGuest et deleteGuest servent aux invités ; saveMusic sert à la musique. |
| `signatures.ts` | Tronc commun | `requestSignature`, `signDocument`, `setReminders` |
| `space.ts` | Tronc commun | `sendMessage`, `deleteDocument`, `addTimelineSlot`, `updateTimelineSlot`, `deleteTimelineSlot`, `addTimelineComment` |
| `suite.ts` | Tronc commun | `inviteTeammate`, `removeTeammate`, `acceptTeamInvite`, `saveAvailability`, `deleteAvailability`, `bookAppointment`, `cancelAppointment`, `ensureRsvp`, `submitRsvp`, `addTable`, `assignSeat`, `saveBudget`, `saveSite`, `rotateCalendar` |
| `templates.ts` | Tronc commun | `applyTimelineTemplate`, `suggestTimelineTemplate`, `savePersonalTemplate` |
| `tester-grants.ts` | Tronc commun mais à généraliser | `createInvite`, `resendTesterGrant`, `activateTesterGrant`, `revokeTesterGrant` |
| `true-price.ts` | Tronc commun mais à généraliser | `saveTruePriceInputs`, `loadTruePriceInputs` |
| `vault.ts` | Tronc commun | `addVaultItem`, `removeVaultItem`, `shareVaultFromForm`, `shareVaultItem` |
| `vendor.ts` | Tronc commun | `saveVendorProfile`, `addOffer`, `saveOfferPromo`, `deleteOffer`, `deletePhoto`, `restoreDefaultHeroPhoto` — Les photos supprimées par deletePhoto sont celles de la vitrine commune. |
| `vendor-vault.ts` | Tronc commun | `saveVaultFile`, `replaceVaultFile`, `updateVaultFile`, `shareVaultFiles` |
| `venue.ts` | Tronc commun | `rememberVenuePoint` |
| `weddings.ts` | Tronc commun | `createWedding`, `createInvitation`, `revokeInvitation`, `resendInvitation`, `acceptInvitation`, `declineInvitation` |

Les comptages par fichier rangent toutes les actions d’un fichier dans la même catégorie ; les fichiers mixtes sont signalés ci-dessus.


## 2. Stockage du métier et branchements actuels

### 2.1 Base de données

- **Source principale : `vendor_profiles.category`**, de type enum PostgreSQL `vendor_category`, obligatoire, sans valeur par défaut.
- L'enum contient **19 valeurs** : `photographer`, `dj`, `florist`, `caterer`, `venue`, `planner`, `beauty`, `other`, `videographer`, `officiant`, `cake`, `wine`, `animation`, `decor`, `hair`, `makeup`, `attire`, `stationery`, `transport`.
- Autres emplacements, en texte libre :
  - `invitations.invitee_trade` : métier proposé à un prestataire invité. `accept_invitation` ne l'applique que si le profil est encore en `other`.
  - `tester_grants.trade` : métier d'un accès testeur, `photographer` par défaut.
  - `quote_intakes.category` : métier extrait d'un devis déposé par le couple.
  - `profile_field_access.category` : visibilité des champs du profil de mariage selon le métier.
  - `vendor_profiles.music_kind` : sous-type musical `dj`, `band`, `orchestra` ou `choir`. Aucune utilisation trouvée dans `src` hors types générés.
- À ne pas confondre avec `profiles.role` (enum `app_role` : `vendor` ou `couple`), qui distingue les deux espaces, ni avec `vendor_activity`, qui décrit le statut juridique et fiscal.
- Un utilisateur n'a **qu'un seul profil prestataire** (`vendor_profiles.user_id` est unique), donc un seul métier. Le mariage n'enregistre pas le métier utilisé par un prestataire pour ce mariage.
- `src/server/session.ts` charge le profil dont `user_id` correspond à l'utilisateur connecté. Un membre d'équipe (`vendor_members`) peut avoir accès aux mariages via `is_wedding_staff`, mais la session ne recherche pas le profil du titulaire : à vérifier et à unifier avant d'ouvrir le tronc aux traiteurs et lieux, qui travaillent souvent en équipe.

### 2.2 Code

- `src/lib/domain/categories.ts` ne reconnaît que **10** des 19 valeurs : `photographer`, `videographer`, `dj`, `florist`, `caterer`, `venue`, `planner`, `beauty`, `officiant`, `other`. Les 9 autres sont traitées comme absentes par `isVendorCategory`, puis affichées comme « Prestataire ».
- `SIGNUP_VENDOR_CATEGORIES` limite l'inscription à 5 métiers : photographe, vidéaste, DJ, traiteur, fleuriste (`src/components/auth/auth-flow.tsx`). En revanche, `/bienvenue` et le formulaire de profil proposent les 10 métiers.
- Écriture : `src/server/signup-materialize.ts` à l'inscription, puis `completeVendor` (`src/server/actions/auth.ts`), `saveBusinessBasics` (`src/server/actions/account.ts`) et `saveVendorProfile` (`src/server/actions/vendor.ts`). Le prestataire peut donc changer lui-même de métier, sans contrôle particulier.

| Mécanisme | Où | Comportement |
|---|---|---|
| Fiches visibles | `src/lib/domain/trades.ts` | `sheetsFor` donne « pratique » à tous ; photos au photographe et au vidéaste ; invités au traiteur et au lieu ; musique au DJ ; tout au couple et au wedding planner. |
| Droits équivalents en base | Fonctions SQL `can_see_sheet`, `can_manage_gallery`, `can_edit_shots`, `can_read_seating`, `can_read_wedding_songs`, `can_read_beauty` | Doublonnent les décisions du code. Environ 16 fonctions SQL dépendent du métier. |
| Accès aux pages | `/galerie`, `/mariage/[id]/galerie`, `/musique`, `/invites`, `/fleurs` | Redirection ou refus selon le métier. |
| Contenu par métier | `src/lib/domain/questions.ts`, `profile.ts`, `client-documents.ts`, `timeline-templates.ts`, `delivery.ts`, `trades.ts` | Dictionnaires indexés par métier pour les questionnaires, champs pratiques, documents demandés, modèles de déroulé, étapes de livraison et exemples d'offres. |
| Libellés et icônes | `categoryLabel`, `vendorSpaceTitle`, `src/components/wedding/vendor-bubbles.tsx` | Nom du métier et icône dans les bulles du couple. |
| Rappels | SQL `run_due_reminders` | Rappels différents pour les groupes photo et pour la liste d'invités. |

Environ 70 fichiers source hors tests font référence à ces listes ou à des valeurs de métier ; une partie ne fait qu'afficher un libellé.

**Incohérences à corriger ou à trancher :**
1. Le vidéaste est un « métier photo » pour `canDeliver` et peut ouvrir `/galerie`, mais la galerie privée d'un mariage et ses livraisons n'acceptent que `photographer`.
2. Les données `gallery_photos` et `gallery_settings` sont rattachées au mariage seulement, sans `vendor_id` : un mariage ne peut pas séparer facilement deux photographes, ou un photographe et un vidéaste.
3. Les pages `/mariage/[id]/reperage`, `/second-shooter` et l'action `saveScoutNotes` ne vérifient pas le métier. Elles sont donc visibles par tous les métiers.
4. Les écrans les plus récents (accueil, onglets, jour J) ignorent souvent le métier, alors que les écrans plus anciens le prennent en compte.

### 2.3 Existant pour DJ et traiteur

- **DJ** : `/musique` liste les mariages avec une note libre `wedding_music.notes` (2 000 caractères). La table `wedding_songs` existe en base (titre, artiste, moment, lien Apple/iTunes), mais aucune utilisation n'a été trouvée dans le code applicatif. Le couple peut lire et écrire cette table ; le DJ peut la lire et la modifier.
- **Traiteur** : `/invites` compte les lignes de `guests` et affiche `guests.dietary`, sans distinguer présents et absents. Le RSVP est réservé au couple dans l'interface. `submit_rsvp` ajoute chaque invité présent à `guests`, sans relier les deux lignes. La table détaillée `guest_diets` n'est lisible que par le couple ; le traiteur reçoit des totaux via `diet_shared_totals` si le couple a activé le partage. Les données alimentaires sont soumises au consentement de santé.

## 3. Architecture proposée

### 3.1 Convention de nommage

- Conservation des identifiants anglais existants de l'enum comme clés stables : `TradeId = photographer | videographer | dj | florist | caterer | …`.
- Modules nommés `<trade>.<fonction>` : `photographer.gallery`, `photographer.scout`, `dj.music`, `dj.moments`, `caterer.menus`, `caterer.tasting`, `caterer.covers`.
- Nouvelles URL en français, cohérentes avec l'existant : `/mariage/[id]/metier/<module>`, par exemple `/mariage/…/metier/musique`, et `/metier/<module>` pour la vue sur tous les mariages.
- URL existantes conservées : `/galerie`, `/mariage/[id]/galerie`, `/reperage`, `/musique`, etc. Les anciennes URL propres à un métier deviennent des redirections seulement si nécessaire ; les liens déjà envoyés aux couples doivent continuer à fonctionner.
- Nouvelles tables préfixées par le module : `dj_*`, `caterer_*`. Pas de renommage des tables existantes.

### 3.2 Dossiers

```text
src/
  trades/
    types.ts                    # TradeConfig, TradeModule
    index.ts                    # TRADE_REGISTRY, getTrade(id), hasModule(...)
    photographer/config.ts
    dj/config.ts
    caterer/config.ts
    florist/config.ts
    videographer/config.ts
    venue/config.ts
    planner/config.ts
    generic/config.ts           # other et métiers pas encore ouverts
  modules/
    photographer/
      gallery/                  # module.ts, actions.ts, queries.ts, vendor.tsx, couple.tsx, schema.ts
      photo-groups/
      scout/
    dj/
      music/
      moments/
    caterer/
      menus/
      tasting/
      diets/
      covers/
      venue-sheet/
    shared/...                  # éventuels modules activables par plusieurs métiers
  server/trades/
    context.ts                  # resolveTradeContext(session, weddingId)
    modules.ts                  # chargement des requêtes serveur et du contexte IA
  components/trades/
    module-ui.tsx               # association module -> composants prestataire et couple, chargement différé
  app/(chrome)/
    mariage/[id]/metier/[module]/page.tsx   # route générique pour les nouveaux modules
    metier/[module]/page.tsx
  lib/domain/                   # tronc commun existant, conservé
  server/actions/               # actions du tronc commun, conservées
```

Déplacer les fichiers photo seulement à la fin, ou ne pas les déplacer : le manifeste du module peut simplement réexporter le code existant. Cela réduit le risque de conflit avec les lots en cours.

Séparer configuration et composants : la configuration doit pouvoir être importée côté client sans embarquer de code serveur.

### 3.3 Contenu du registre

```ts
type TradeConfig = {
  id: TradeId;
  availability: "available" | "beta" | "hidden";
  labels: {
    name: string; spaceTitle: string; icon: string;
    deliverable: string; crewMember: string; portfolio: string;
  };
  home: { shortcuts: LinkConfig[]; rows: LinkConfig[] };
  wedding: {
    tabs: TabConfig[];              // onglets communs + onglets métier, dans l'ordre
    quickActions: LinkConfig[];
    nextSteps: StepConfig[];
    dayChecklist: string[];
    lifecycleLabels: string[];
  };
  modules: ModuleId[];
  quotes: {
    titleExample: string;
    presets: { label: string; unit: "flat" | "hour" | "guest" | "day"; optional: boolean }[];
    defaultOptions: OfferOption[];
    costLabels: Record<string, string>;
    contractClauses: ClauseConfig[];
  };
  questionnaire: { questionId: string; prompt: string; type: string; sharedField?: string }[];
  firstMeeting: FirstMeetingQuestion[];
  documents: DocumentTemplate[];
  timelineTemplateId: string;
  deliverySteps: string[];
  ai: { vocabulary: string[]; instructions: string; suggestedQuestions: string[] };
  coupleWidgets: CoupleWidgetConfig[];
};
```

`getTrade` remplace progressivement `categoryLabel`, `sheetsFor`, `canDeliver` et les tests directs du type `category === "photographer"`. Conserver une enveloppe de compatibilité dans `src/lib/domain/categories.ts` et `src/lib/domain/trades.ts` pendant la transition. Ajouter une règle de lint pour interdire de nouveaux tests directs dans le tronc commun.

La visibilité des champs partagés (`profile.ts` et `profile_field_access`) doit rester unique : le registre peut en dériver la liste, mais la base reste l'autorité pour les droits.

### 3.4 Contrat d'un module métier

Chaque `module.ts` déclare :
- `id`, libellé, icône et URL ;
- les rôles autorisés à lire et à écrire ;
- la page prestataire et la page de vue d'ensemble ;
- le widget couple, avec un résumé court et l'action attendue du couple ;
- les validations des entrées ;
- un fournisseur de contexte IA et les notifications émises ;
- les tables à inclure dans l'export et la suppression du compte.

Une garde serveur unique, `requireModule(weddingId, moduleId)`, vérifie l'appartenance au mariage, le métier, l'activation du module et le droit d'écriture pendant l'essai. La même vérification est répétée dans chaque action serveur : masquer un onglet ne suffit pas.

Côté couple, le métier utilisé est celui **du prestataire concerné**, jamais celui d'une session couple. Un couple ayant deux traiteurs ou un photographe et un vidéaste voit un widget distinct pour chacun.

Règle de dépendance : les modules peuvent importer le tronc commun ; le tronc commun ne connaît que le registre et le contrat des modules.

Contrainte d'affichage : chaque écran doit tenir sans défiler à 1440×900, à 1440×780 et sur mobile 390 px. Les modules s'intègrent dans la fiche existante, avec pagination ou un menu « Plus » ; ils ne créent pas de nouvel en-tête.

### 3.5 Évolutions de base de données (description seulement)

**Étapes 1 et 2 : base minimale, toutes les migrations additives.**
1. Conserver l'enum `vendor_category` et `vendor_profiles.category`. Aucune migration des comptes existants.
2. Créer une table de référence `trade_modules` (`trade`, `module_id`, `enabled`), synchronisée avec le registre par migration, pour des droits vérifiables en SQL. Alternative plus légère : une fonction SQL unique `vendor_has_module`. Éviter que les deux listes divergent grâce à un test, dans l'esprit de `src/lib/domain/schema-sql.test.ts`.
3. Créer la fonction `can_access_trade_module(wedding_id, vendor_id, module_id, mode)` : autorise le couple du mariage selon le module, et le prestataire ou ses équipiers habilités si le prestataire est membre du mariage et possède le module. Prendre en compte `vendor_members`.
4. Facultatif : `wedding_members.vendor_id` et `trade`, pour figer le prestataire et son métier sur un mariage. Cela empêche qu'un changement de métier dans le profil modifie silencieusement l'accès aux anciennes données. À ne remplir qu'après analyse.
5. Aligner les listes : soit reconnaître dans le code les 9 valeurs supplémentaires de l'enum, soit documenter qu'elles restent fermées. Les nouvelles valeurs passent par `ALTER TYPE … ADD VALUE`. Ne pas supprimer de valeur.
6. Livraisons : s'appuyer d'abord sur `delivery_tracks`. Pour des fichiers génériques, créer `trade_deliverables` (`id`, `wedding_id`, `vendor_id`, `module_id`, `storage_path`, …) avec son propre stockage privé. Conserver les politiques photo actuelles.
7. Premiers rendez-vous : ajouter une clé `question_key` facultative à `vendor_rdv_answers`, en conservant `question_index` pour les anciennes réponses.
8. Contrats et devis : ajouter aux lignes de devis une unité et une quantité si le format actuel ne les permet pas ; stocker la version des clauses avec le document au moment de l'émission.
9. Autorisations : ajouter `content_kind` avec la valeur par défaut `photo` à `photo_publication_choices`.

**Règles communes aux nouvelles tables :**
- chaque table métier porte `wedding_id` et `vendor_id`, avec suppression en cascade et index sur ces deux colonnes ;
- RLS activée, comme sur les 153 tables actuelles ;
- politiques restrictives de lecture seule en fin d'essai, comme les politiques `*_readonly_*` existantes ;
- ajout aux exports, à la suppression de compte et à la purge de fin d'essai (`src/server/trial-purge.ts`), puis régénération de `src/lib/database.types.ts`.

**Tables propres au DJ**
- Étendre `wedding_songs` : ajouter `vendor_id`, `list_type` (`play` / `avoid`), `source` (`manual`, `spotify`, `deezer`, `apple`), `source_url`, `external_id`, `status` (`proposed`, `accepted`, `rejected`) et `added_by`. Adapter la contrainte de liste et les politiques. Comme la table est aujourd'hui unique par mariage, reprendre les lignes existantes en les rattachant au DJ du mariage.
- `dj_playlist_imports` : lien externe, prestataire, statut et date d'import.
- `dj_key_moments` : moment (entrée, ouverture de bal, gâteau…), morceau, consignes, `timeline_slot_id` vers `timeline_slots`, statut de validation.
- `dj_song_votes` : un vote par utilisateur et par morceau.
- `dj_song_comments` : commentaires sur un morceau ou un moment.
- Conserver `wedding_music.notes` comme note générale.

**Tables propres au traiteur**
- `caterer_menus` : menu, prestation (cocktail, dîner, brunch…), prix par adulte et par enfant, statut (brouillon, proposé, validé).
- `caterer_menu_options` et `caterer_menu_items` : plats, boissons, suppléments, allergènes déclarés par le traiteur.
- `caterer_guest_choices` : choix du menu par invité.
- Dégustation : ajouter à `appointments` un `kind` facultatif (valeur par défaut : rendez-vous ordinaire) ou créer `caterer_tastings` liée à `appointments`, avec participants et retour du couple.
- Régimes : réutiliser `guest_diets` et ajouter une fonction de partage nominatif, activée par le consentement du couple pour un traiteur donné.
- Couverts : ajouter `guest_id` facultatif à `rsvp_answers`, et dans `guests` un type adulte/enfant et un statut de présence. Créer `caterer_cover_snapshots` pour figer le nombre de couverts validé à la date limite.
- Fiche technique : réutiliser `technical_needs`, `tech_templates`, `wedding_tech`, `venue_capabilities` et `venue_limits`. Ajouter les champs de restauration (cuisine, froid, eau, horaires de déchargement) dans les champs JSON existants ou dans `caterer_venue_sheets`. Étendre les droits du traiteur sur sa propre fiche, sans lui donner le droit de modifier les capacités déclarées par le lieu.

## 4. Modules spécifiques

### 4.1 DJ

| Module | Description | Effort |
|---|---|---|
| `dj.music` : playlists | Deux listes distinctes, « à passer » et « à ne pas passer », avec genres préférés. Le DJ accepte ou refuse une proposition. Un morceau « à ne pas passer » ne peut pas être ajouté aux moments clés sans avertissement. La liste noire reste visible le jour J, y compris hors connexion. | M |
| `dj.moments` : moments clés | Entrée, cérémonie, cocktail, ouverture de bal, gâteau, discours, fin de soirée. Pour chaque moment : morceau, point de départ, nom à annoncer, consignes et surprise à ne pas dévoiler à certains invités. | M |
| Import Spotify / Deezer | Coller un lien de titre ou de playlist ; récupérer titre, artiste, visuel et lien d'origine, puis prévisualiser et supprimer les doublons avant validation. Ne stocker que les références et métadonnées, pas les fichiers audio. Valider les domaines autorisés côté serveur. Prévoir une saisie manuelle de secours : les API de ces services limitent l'accès aux playlists et peuvent exiger une connexion ou un compte développeur. Vérifier les conditions d'utilisation avant de promettre l'import complet d'une playlist. | M/L |
| Votes et commentaires du couple | Les deux mariés proposent, votent et commentent ; le DJ répond et marque le commentaire comme résolu. Notification unique par mise à jour groupée, via le système commun. Votes des invités possibles plus tard, désactivés par défaut. | M |
| Synchronisation avec le planning | Chaque moment est lié à un créneau de `timeline_slots`. Si le couple décale un horaire, la feuille du DJ suit et signale le changement. Le DJ propose une modification via `timeline_suggestions` lorsqu'il ne peut pas modifier directement le déroulé. Vue jour J « musique du moment suivant ». | M |
| Fiche technique DJ (secondaire) | Puissance électrique, prises, espace d'installation, microphones, limiteur de son et heure de fin, sur les tables techniques communes. | S |

Widget couple : « Notre musique », avec nombre de titres proposés, moments à valider et bouton pour ajouter un morceau. Devis DJ : forfait soirée, heures supplémentaires, vin d'honneur, micros, éclairage, machine à effets.

### 4.2 Traiteur

| Module | Description | Effort |
|---|---|---|
| `caterer.menus` : menus et options | Menus par service (cocktail, dîner, brunch, soirée), plats, boissons, menu enfant et alternatives végétariennes. Prix par couvert ou forfait. Le couple choisit et valide ; le menu validé alimente une ligne de devis. | M |
| `caterer.tasting` : dégustation | Réservation d'un créneau dans l'agenda commun, nombre de participants, rappel, puis avis du couple et choix définitif du menu. Réutilise rendez-vous et disponibilités. | S/M |
| `caterer.diets` : allergies et régimes par invité | Régime et liste des 14 allergènes réglementaires par invité, avec indication de gravité. Synthèse par table à partir du plan de table. Par défaut, le traiteur voit des totaux ; le détail nominatif exige un accord explicite du couple. Supprimer ces données après le mariage selon une durée définie. | M |
| `caterer.covers` : nombre de couverts | Compteur calculé depuis les RSVP : confirmés présents, absents, sans réponse, adultes, enfants, éventuellement repas du personnel. Le couple arbitre les doublons ou invités saisis manuellement. Le traiteur fixe une date limite ; le couple valide le nombre final, enregistré comme instantané et reporté sur le devis ou la facture. Les changements ultérieurs sont signalés sans modifier l'instantané. | M/L |
| `caterer.venue-sheet` : fiche technique du lieu | Accès et horaires de déchargement, cuisine disponible, eau, froid, électricité, vaisselle fournie par le lieu ou apportée, gestion des déchets, contact sur place, solution en cas de pluie. Le traiteur déclare ses besoins et l'application signale les incompatibilités avec les capacités du lieu. | S/M |

Widget couple : « Notre repas », avec menu à valider, prochaine dégustation et couverts confirmés. Devis traiteur : cocktail par personne, dîner adulte, menu enfant, boissons, pièce montée, personnel, location de matériel, frais de déplacement.

Les autres métiers se construisent de la même façon : fleuriste (compositions, installation, récupération), vidéaste (plans, montage, validation du film ; certaines briques de livraison photo peuvent être partagées), lieu (disponibilités, capacités, états des lieux), wedding planner (coordination de tous les prestataires).

## 5. Plan par étapes

| Étape | Contenu | Critère de fin | Effort |
|---|---|---|---|
| 0. Référence | Figer des tests et des captures de l'espace photographe sur les écrans principaux, et des tests des droits actuels. | Référence enregistrée à 1440×900, 1440×780 et 390 px. | 1 j |
| 1. Généraliser le tronc | Extraire libellés, raccourcis, onglets, blocs du jour J, options de devis, clauses PDF, prompts IA et questions du premier rendez-vous dans des valeurs de configuration. Le photographe reçoit exactement les anciennes valeurs. Isoler les composants photo sans changer leurs URL. Masquer ou adapter les éléments photo pour les autres métiers, derrière un indicateur d'activation. | Photographe inchangé à l'écran et dans ses PDF et e-mails ; `lint`, `typecheck`, `test` et tests de bout en bout passent ; test des comptes existants. | 8 à 12 j |
| 2. Registre et contrat des modules | Créer `src/trades` et le contrat `src/modules`. Y regrouper les dictionnaires existants (`questions.ts`, `profile.ts`, `client-documents.ts`, `timeline-templates.ts`, `delivery.ts`). Enregistrer le module photo. Ajouter la garde serveur, les fonctions SQL de droits et une règle de lint. Unifier la résolution du métier pour les membres d'équipe. | Ajouter un métier fictif ne demande qu'un fichier de configuration et aucun changement du tronc ; tous les accès photo restent identiques. | 4 à 6 j |
| 3. Premier métier autre que photo : DJ | Migrations DJ, puis modules musique, moments clés, import de liens, votes et commentaires, synchronisation du planning, widget couple. Tester sur comptes jetables, puis ouvrir à quelques DJ pilotes. | Parcours complet DJ et couple : inscription, prospect, devis, questionnaire, interaction musicale, jour J, facture. Aucune régression photographe. | 8 à 11 j |
| 4. Deuxième métier : traiteur | Menus, dégustation, allergies, couverts liés au RSVP, fiche technique. Revue spécifique des données de santé. | Mêmes critères, avec tests de consentement et de séparation entre deux traiteurs. | 9 à 13 j |
| 5. Métiers suivants | Fleuriste, vidéaste, lieu, wedding planner, un par un. | Chaque métier ouvert à l'inscription dispose au minimum du tronc complet et de son module principal. | 4 à 8 j par métier |

Total jusqu'au premier métier non photo (étapes 0 à 3) : **environ 21 à 30 jours-personne**, hors temps de validation. Ces chiffres sont des estimations issues de la lecture du code.

Je propose le **DJ comme premier métier** : il ne traite pas de données de santé, et les tables `wedding_music` et `wedding_songs` donnent déjà un point de départ. Le traiteur vient ensuite, car les allergies et les couverts demandent des règles de confidentialité et des données RSVP plus précises.

Chaque étape part en preview, est testée par Vito, puis validée par Bastien avant la mise en production. Ouvrir l'inscription d'un métier seulement lorsque son module principal est prêt ; en attendant, un métier non ouvert peut utiliser une configuration générique limitée au tronc commun.
