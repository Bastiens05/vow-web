# VOW

VOW est l'espace partagé entre un prestataire de mariage et ses couples. Le premier métier visé est la photographie, mais le compte prestataire couvre aussi DJ, fleuriste, traiteur, lieu, wedding planner et beauté.

Un prestataire publie une vitrine, crée un mariage, et invite le couple par un lien lié à son e-mail. Les deux retrouvent ensuite, pour ce mariage seulement :

- une conversation en temps réel ;
- des documents ;
- le déroulé du jour, modifiable par les prestataires, lisible et commentable par le couple.

Il n'y a pas de code d'accès commun. L'accès repose sur Supabase Auth (e-mail + mot de passe, ou lien magique) et sur les politiques de sécurité des lignes.

Hors périmètre pour l'instant : budget, playlist, IA, paiements.

## Prérequis

- Node.js 22
- un projet Supabase (local avec le CLI, ou le projet cloud `vow-mvp`)

## Variables d'environnement

Copier `.env.example` vers `.env.local`.

| Variable | Rôle |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | URL du projet. Local : `http://127.0.0.1:54321`. Cloud : `https://hwrcmkvfuytviixqibzo.supabase.co`. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Clé publishable (anon). L'ancien nom `NEXT_PUBLIC_SUPABASE_ANON_KEY` est encore lu. |
| `SUPABASE_SERVICE_ROLE_KEY` | Clé secrète, uniquement pour `npm run seed`. Jamais dans le navigateur. |
| `NEXT_PUBLIC_SITE_URL` | Origine publique du site, sans slash final. Sert aux liens d'invitation et aux redirections d'auth. |

## Base de données

Migrations, dans cet ordre, sur un projet vide :

1. `supabase/migrations/20261110180000_init.sql`
2. `supabase/migrations/20261110210000_practical.sql` — infos pratiques, photos de groupe, invités, et le mode Jour J (décalages, alertes, abonnements push)
3. `supabase/migrations/20261110230000_spaces.sql` — métiers (vidéaste, officiant), fiches visibles par métier (`can_see_sheet`), et Jour J réservé au couple (`shift_timeline_slot`, `post_wedding_alert`)
4. `supabase/migrations/20261110233000_shell.sql` — coquille globale (préférences d'alertes, logo), et le mariage démo isolé (`open_couple_demo`, `leave_couple_preview`, `delete_couple_demo`). Un prestataire ne devient couple que sur ce mariage démo.
5. `supabase/migrations/20261110240000_day_tools.sql` — demandes de devis (`leads`, `submit_quote_request`), modèles de déroulé (le couple les applique, le prestataire les suggère), rappels J-60/J-30/J-14 (`run_due_reminders`) et signatures électroniques simples (`signature_requests`, `record_signature`). L'insertion et la modification de `timeline_slots` sont réservées au couple, y compris via `is_wedding_couple` pour l'essai démo.
6. `supabase/migrations/20261111000000_ledger.sql` — devis, factures, acomptes (`run_deposit_reminders`) et avis. Stripe reste éteint sans `NEXT_PUBLIC_STRIPE_ENABLED=true` et `STRIPE_SECRET_KEY`.
7. `supabase/migrations/20261111010000_daypack.sql` — questionnaire par métier, lieux du jour J, annuaire (téléphone et e-mail seulement si le prestataire les ouvre) et galerie photo / vidéo.
8. `supabase/migrations/20261111020000_mail.sql` — préférences d'e-mail, file d'envoi et désinscription des rappels. Sans `RESEND_API_KEY`, aucun e-mail ne part. Déjà appliquée sur vow-mvp : ne pas la relancer.
9. `supabase/migrations/20261111030000_suite.sql` — équipe (lecture des mariages, facturation au titulaire), calendrier ICS privé, rendez-vous, RSVP, plan de table, budget du couple et page publique des mariés.
10. `supabase/migrations/20261111040000_relay.sql` — relais d'étape, plan pluie, besoins techniques, seuils météo et recommandations tracées. Le texte du déroulé reste modifiable par le couple seul.
11. `supabase/migrations/20261111050000_billing.sql` — essai de 7 jours puis abonnement prestataire, administrateurs (`admin_emails`) et codes test hashés. Les mariés ne sont jamais limités. Stripe n'est pas appelé sans `NEXT_PUBLIC_STRIPE_ENABLED=true` et `STRIPE_SECRET_KEY`. Aucun code n'est livré dans le dépôt.

La météo interroge Open-Meteo (gratuit, usage non commercial) seulement si `WEATHER_ALERTS_ENABLED=true`. Avant une exploitation commerciale, il faut un fournisseur ou un plan commercial : laissez la variable vide. `WEATHER_PROVIDER` vaut `open-meteo` par défaut. Les e-mails produit, y compris le relais, le plan pluie et la météo, partent via Resend si `RESEND_API_KEY` et `EMAIL_FROM` sont définis ; sinon le fil dans l'application et le push (clés VAPID) suffisent.

Le mode Jour J met à jour le déroulé en direct. Le fil d'alertes et le toast fonctionnent sans configuration. Les notifications du téléphone demandent une paire de clés VAPID (`NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`) et la clé `SUPABASE_SERVICE_ROLE_KEY` côté serveur uniquement. Sans ces variables, VOW reste sur le fil dans l'application.

Les fonctions serveur Vercel sont épinglées sur Paris (`cdg1` dans `vercel.json`), à côté du projet Supabase `eu-west-3`.

Trois crons Vercel, une fois par jour à 06:00 UTC : `/api/cron/reminders` pour les rappels J-60/J-30/J-14, `/api/cron/deposits` pour les acomptes à échéance, et `/api/cron/weather` pour la météo (il ne fait rien tant que `WEATHER_ALERTS_ENABLED` n'est pas `true`). Le plan Hobby n'autorise qu'une exécution quotidienne par chemin. Chaque travail est idempotent. Stripe n'est appelé que si `NEXT_PUBLIC_STRIPE_ENABLED=true` et `STRIPE_SECRET_KEY` sont définis.

Il crée les tables, les fonctions (`create_wedding`, `create_invitation`, `accept_invitation`, `preview_invitation`), active la RLS sur chaque table, ajoute `messages` à la publication temps réel, et crée les buckets Storage.

### Local

```bash
npx supabase start
npx supabase migration up
```

`supabase/config.toml` désactive la confirmation d'e-mail en local (`enable_confirmations = false`) pour que l'inscription ouvre l'espace tout de suite. Les e-mails de réinitialisation partent vers Mailpit : `http://127.0.0.1:54324`.

Le fichier `supabase/seed.sql` est volontairement vide : le seed passe par l'API Admin, qui reste compatible avec le schéma Auth.

```bash
npm run seed
```

Adresse légale publiée : Bastien Sellier EI, 33 rue de la Chaussée d'Antin, 75009 Paris (SIREN 934 683 624). Elle figure sur les mentions légales, les CGU, les CGV et la confidentialité. Tant que `LEGAL_SIRET` est vide, ces pages affichent le SIREN. Quand le SIRET de Paris arrive, renseigner `LEGAL_SIRET` avec les 14 chiffres. `LEGAL_SHOW_ADDRESS` vaut true par défaut. L'adresse personnelle d'Arcins n'est jamais affichée. Le médiateur est affiché par défaut : Société Médiation Professionnelle, convention du 30/11/2026, saisine `saisine@mediateur-consommation-smp.fr`. `LEGAL_MEDIATOR_CONFIRMED=false` le masque.

L'Agent (`/api/agent/chat` et `/api/assistant`) utilise `google/gemini-2.5-flash`. Les brouillons courts (demandes, devis) utilisent `google/gemini-2.5-flash-lite`. Le compteur mensuel applique le tarif de chaque modèle. Le plafond par défaut est `AI_MONTHLY_BUDGET_EUR=5`.

Comptes de démonstration (mot de passe `DemoVow2026!`) :

- prestataire photographe : `camille@demo.vow.test`
- traiteur : `nina@demo.vow.test`
- couple : `lea@demo.vow.test`

Ne lancez pas ce seed sur un projet public : le mot de passe est connu.

### Projet cloud `vow-mvp`

Référence : `hwrcmkvfuytviixqibzo`, région `eu-west-3`.

```bash
npx supabase link --project-ref hwrcmkvfuytviixqibzo
npx supabase db push
```

Ou, dans le SQL Editor du dashboard, coller les fichiers dans l'ordre ci-dessus, chacun une seule fois. `20261110233000_shell.sql` n'est pas encore appliqué sur `vow-mvp`.

Les buckets `vendor-media` (public) et `wedding-documents` (privé) sont créés par la migration. Vérifiez-les dans Storage après l'application. Aucune création manuelle n'est nécessaire si la migration passe.

### Auth à régler dans le dashboard

Authentication → URL Configuration :

- Site URL : `http://127.0.0.1:3000` en local, puis l'URL Vercel en production.
- Redirect URLs :
  - `http://127.0.0.1:3000/auth/callback`
  - `http://127.0.0.1:3000/auth/confirm`
  - `http://localhost:3000/auth/callback`
  - `http://localhost:3000/auth/confirm`
  - `https://<domaine-vercel>/auth/callback`
  - `https://<domaine-vercel>/auth/confirm`

Authentication → Providers → Email : e-mail activé, et **« Confirm email » désactivé**. Sinon l'inscription crée le compte mais n'ouvre pas de session, et l'espace n'est pas créé tout de suite. En local, `supabase/config.toml` a déjà `enable_confirmations = false`.

L'inscription et la connexion utilisent l'e-mail et un mot de passe d'au moins 8 caractères. Le seul e-mail d'authentification prévu est « Mot de passe oublié ? » : Supabase envoie un lien de réinitialisation vers `/auth/callback?next=/mot-de-passe`, qui dépose la personne sur la page pour choisir un nouveau mot de passe. `/auth/confirm` accepte aussi un `token_hash` de type `recovery`. Les URL autorisées doivent inclure `https://<site>/auth/callback` et `https://<site>/auth/confirm`.

Deux navigateurs, ou deux fenêtres privées, gardent deux sessions. Deux onglets du même profil partagent les cookies : la seconde connexion remplace la première.

La double sécurité par SMS reste cachée tant que `SMS_ENABLED` n'est pas `true`. L'activer ne suffit pas : Supabase a besoin d'un fournisseur SMS (Twilio ou équivalent) et de `[auth.mfa.phone]`. Ne pas l'activer tant que ce fournisseur n'est pas en place.

Les e-mails de l'application (invitation, rappel, acompte, demande de devis, devis, facture, contrat, alerte Jour J) passent par l'API HTTP de Resend. `RESEND_API_KEY` et `EMAIL_FROM` doivent être tous les deux définis. Sinon l'envoi est ignoré et le comportement actuel (lien à copier, alerte dans l'application) reste en place. Les rappels respectent le réglage « Rappels avant le mariage » et le lien de désinscription en bas du message. Les invitations utilisent un lien magique Supabase quand `SUPABASE_SERVICE_ROLE_KEY` est présent : le destinataire arrive dans le mariage. Sans cette clé, le bouton ouvre la page d'invitation.

Pour que les e-mails d'authentification Supabase partent aussi par Resend, et pour pouvoir afficher `{{ .Token }}` :

1. Créer un domaine vérifié dans Resend, et une clé API.
2. Supabase → Authentication → Emails → SMTP Settings : activer le SMTP personnalisé.
3. Hôte `smtp.resend.com`, port `465`, utilisateur `resend`, mot de passe = la clé API Resend, expéditeur = la même adresse que `EMAIL_FROM`.
4. Dans le modèle « Magic link » (et « Confirm signup » si besoin), ajouter `{{ .Token }}` à côté de `{{ .ConfirmationURL }}`.
5. Alors seulement, poser `NEXT_PUBLIC_AUTH_OTP_CODE=true`. Le champ à 6 chiffres apparaît. Sans `{{ .Token }}` dans le modèle, laisser la variable vide.

## Lancer l'application

```bash
npm install
npm run dev
```

Ouvrir `http://127.0.0.1:3000`.

## Vérifications

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

Le parcours de bout en bout (inscription prestataire, vitrine, mariage, invitation, arrivée du couple, messages, déroulé, document) :

```bash
npx playwright install chromium
npm run test:e2e
```

Il faut un Supabase local déjà démarré, avec les variables dans `.env.local`. Le test crée ses propres comptes, il ne dépend pas du seed.

## Déployer sur Vercel

1. Pousser ce dépôt et l'importer dans Vercel. Framework : Next.js. Aucune commande de build particulière.
2. Renseigner les quatre variables d'environnement (la clé service role seulement si vous exécutez le seed depuis un environnement de confiance ; l'application en ligne n'en a pas besoin).
3. Déployer.
4. Revenir dans Supabase et ajouter l'URL Vercel comme Site URL et dans les Redirect URLs, comme ci-dessus.
5. Appliquer la migration si ce n'est pas déjà fait.

## Ce que la sécurité couvre

- Chaque table `public` a la RLS activée. Un membre ne lit que les mariages auxquels il appartient.
- Le décalage du jour J (`shift_timeline_slot`) et l'alerte (`post_wedding_alert`) exigent `is_wedding_couple`. Un prestataire lit le déroulé, il ne le décale pas.
- `is_demo` et `couple_preview` ne se changent pas par un update direct. Seul `open_couple_demo` les pose, et seulement sur le mariage d'essai du prestataire. Un mariage client ne peut pas être basculé en couple.
- `can_see_sheet` limite les photos de groupe au couple, au photographe, au vidéaste et au wedding planner, et les invités (tables, régimes) au couple, au traiteur, au lieu et au wedding planner. Les autres métiers voient les adresses, pas ces listes.
- La création d'un mariage et l'acceptation d'une invitation passent par des fonctions qui vérifient le rôle du compte. Il n'existe pas de code prestataire en dur.
- L'invitation n'est acceptée que si l'e-mail du compte connecté est celui de l'invitation, et si le rôle (couple ou prestataire) correspond.
- `vendor-media` est un bucket public pour que la vitrine publiée s'affiche sans clé secrète. Les noms de fichiers sont des identifiants aléatoires. `wedding-documents` reste privé : le téléchargement passe par une URL signée, après contrôle d'appartenance au mariage.
