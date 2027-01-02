import { greetingLine } from "@/lib/domain/auth-confirm";

export const EMAIL_TEMPLATE_VERSION = "emails-2027-01-01";

export function emailFooter(settingsUrl: string): string {
  return [
    "Vous recevez cet e-mail en raison de votre utilisation de Ringlink.",
    `Gérer mes notifications : ${settingsUrl}`,
    "Une question ? contact@ringlink.fr",
    "Ringlink — Bastien Sellier EI, SIREN 934 683 624 — https://ringlink.fr",
  ].join("\n");
}

export const notificationEmails = {
  quoteSent: (input: { firstName: string; vendor: string; number: string }) => ({
    subject: `${input.vendor} vous a envoyé un devis`,
    heading: `${input.vendor} vous a envoyé un devis`,
    body: `${greetingLine(input.firstName)}\n${input.vendor} vous a envoyé le devis ${input.number}. Vous pouvez en consulter le détail et l'accepter dans votre espace Ringlink, gratuit pour les couples.\nÀ bientôt,\nRinglink`,
    buttonLabel: "Consulter le devis",
  }),
  quoteAccepted: (input: { firstName: string; couple: string; number: string; date: string }) => ({
    subject: `${input.couple} a accepté votre devis ${input.number}`,
    heading: `${input.couple} a accepté votre devis ${input.number}`,
    body: `Bonjour ${input.firstName},\n${input.couple} a accepté votre devis ${input.number} le ${input.date}. Vous le retrouvez dans votre espace Ringlink.\nÀ bientôt,\nRinglink`,
    buttonLabel: "Voir le devis",
  }),
  quoteRefused: (input: { firstName: string; couple: string; number: string }) => ({
    subject: `${input.couple} a refusé votre devis ${input.number}`,
    heading: `${input.couple} a refusé votre devis ${input.number}`,
    body: `Bonjour ${input.firstName},\n${input.couple} a refusé votre devis ${input.number}. Vous le retrouvez dans votre espace Ringlink.\nÀ bientôt,\nRinglink`,
    buttonLabel: "Voir le devis",
  }),
  contractSent: (input: { firstName: string; vendor: string }) => ({
    subject: `${input.vendor} vous a envoyé un contrat à signer`,
    heading: `${input.vendor} vous a envoyé un contrat à signer`,
    body: `Bonjour ${input.firstName},\n${input.vendor} vous a envoyé le contrat de votre mariage. Vous pouvez le lire et le signer dans votre espace Ringlink. Le formulaire de rétractation est joint.\nÀ bientôt,\nRinglink`,
    buttonLabel: "Lire le contrat",
  }),
  contractSigned: (input: { firstName: string; couple: string; date: string }) => ({
    subject: `Le contrat de ${input.couple} a été signé`,
    heading: `Le contrat de ${input.couple} a été signé`,
    body: `Bonjour ${input.firstName},\nLa signature du contrat concernant ${input.couple} est terminée depuis le ${input.date}. Vous pouvez consulter le contrat signé dans Ringlink.\nÀ bientôt,\nRinglink`,
    buttonLabel: "Voir le contrat",
  }),
  newMessage: (input: { firstName: string; sender: string }) => ({
    subject: `Nouveau message de ${input.sender}`,
    heading: `Nouveau message de ${input.sender}`,
    body: `${greetingLine(input.firstName)}\n${input.sender} vous a envoyé un message dans Ringlink.\nÀ bientôt,\nRinglink`,
    buttonLabel: "Lire le message",
  }),
  documentRequested: (input: { firstName: string; vendor: string; document: string }) => ({
    subject: `${input.vendor} vous demande un document`,
    heading: `${input.vendor} vous demande un document`,
    body: `${greetingLine(input.firstName)}\n${input.vendor} vous demande de lui transmettre le document suivant : ${input.document}. Vous pouvez le déposer dans votre espace Ringlink.\nÀ bientôt,\nRinglink`,
    buttonLabel: "Déposer le document",
  }),
  galleryAvailable: (input: { firstName: string; vendor: string; gallery: string }) => ({
    subject: `Votre galerie de ${input.vendor} est disponible`,
    heading: `Votre galerie de ${input.vendor} est disponible`,
    body: `Bonjour ${input.firstName},\nLa galerie « ${input.gallery} » préparée par ${input.vendor} est maintenant disponible.\nÀ bientôt,\nRinglink`,
    buttonLabel: "Voir la galerie",
  }),
  trialJ3: (input: { firstName: string; date: string }) => ({
    subject: "Votre essai Ringlink Pro se termine dans 3 jours",
    heading: "Votre essai Ringlink Pro se termine dans 3 jours",
    body: `Bonjour ${input.firstName},\nVotre essai gratuit de Ringlink Pro se termine le ${input.date}. Si vous souhaitez continuer, vous pouvez choisir une formule mensuelle ou annuelle : Essentiel à 29 € par mois ou 290 € par an, Pro à 39 € par mois ou 390 € par an, Studio à 69 € par mois ou 690 € par an (TVA non applicable, art. L.233-3 du CIBS).\nSi vous ne faites rien, aucun paiement ne sera prélevé. Votre compte passera en accès limité et vous aurez 30 jours pour vous abonner ou exporter vos données.\nÀ bientôt,\nRinglink`,
    buttonLabel: "Choisir une formule",
  }),
  trialJ1: (input: { firstName: string; date: string }) => ({
    subject: "Votre essai Ringlink Pro se termine demain",
    heading: "Votre essai Ringlink Pro se termine demain",
    body: `Bonjour ${input.firstName},\nVotre essai gratuit de Ringlink Pro se termine demain, le ${input.date}. Si vous souhaitez continuer, vous pouvez choisir une formule mensuelle ou annuelle : Essentiel à 29 € par mois ou 290 € par an, Pro à 39 € par mois ou 390 € par an, Studio à 69 € par mois ou 690 € par an (TVA non applicable, art. L.233-3 du CIBS).\nSi vous ne faites rien, aucun paiement ne sera prélevé. Votre compte passera en accès limité et vous aurez 30 jours pour vous abonner ou exporter vos données.\nÀ bientôt,\nRinglink`,
    buttonLabel: "Choisir une formule",
  }),
  trialJ0: (input: { firstName: string; limit: string }) => ({
    subject: "Votre essai Ringlink Pro est terminé",
    heading: "Votre essai Ringlink Pro est terminé",
    body: `Bonjour ${input.firstName},\nVotre essai gratuit de Ringlink Pro est terminé. Aucun paiement n'a été prélevé.\nVotre compte est maintenant en accès limité. Vous pouvez vous abonner ou exporter vos données jusqu'au ${input.limit}. Après cette date, le compte et les données, photos comprises, seront supprimés, sauf obligation légale de conservation. Pensez à exporter vos factures : vous devez les conserver 10 ans.\nÀ bientôt,\nRinglink`,
    buttonLabel: "Choisir une formule",
  }),
  purgeWarning: (input: { firstName: string; days: 7 | 1; limit: string }) => ({
    subject:
      input.days === 7
        ? "Vos données Ringlink seront supprimées dans 7 jours"
        : "Vos données Ringlink seront supprimées demain",
    heading: input.days === 7 ? "Suppression dans 7 jours" : "Suppression demain",
    body:
      input.days === 7
        ? `Bonjour ${input.firstName},\nDans 7 jours, le ${input.limit}, votre période d'accès limité prendra fin. Sans abonnement, le compte prestataire et ses données, photos comprises, seront alors supprimés. Vous pouvez encore vous abonner ou exporter vos données, et en particulier vos factures : vous devez les conserver 10 ans. Les comptes des couples ne sont pas supprimés.\nÀ bientôt,\nRinglink`
        : `Bonjour ${input.firstName},\nDemain, le ${input.limit}, votre période d'accès limité prendra fin. Sans abonnement, le compte prestataire et ses données, photos comprises, seront alors supprimés. Exportez vos données dès aujourd'hui, et en particulier vos factures : vous devez les conserver 10 ans. Les comptes des couples ne sont pas supprimés.\nÀ bientôt,\nRinglink`,
    buttonLabel: "Exporter mes données",
  }),
};

export function lifecycleNotificationMail(
  kind: string,
  input: { firstName: string; date: string; limit: string },
): { subject: string; heading: string; body: string; buttonLabel: string } | null {
  if (kind === "trial_j3") return notificationEmails.trialJ3({ firstName: input.firstName, date: input.date });
  if (kind === "trial_j1") return notificationEmails.trialJ1({ firstName: input.firstName, date: input.date });
  if (kind === "trial_j0") return notificationEmails.trialJ0({ firstName: input.firstName, limit: input.limit });
  if (kind === "purge_j7") return notificationEmails.purgeWarning({ firstName: input.firstName, days: 7, limit: input.limit });
  if (kind === "purge_j1") return notificationEmails.purgeWarning({ firstName: input.firstName, days: 1, limit: input.limit });
  return null;
}
