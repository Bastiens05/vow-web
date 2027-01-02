export const NOTIFICATION_EVENTS = [
  { id: "quote_sent", label: "Devis envoyé au couple", audience: "both" },
  { id: "quote_accepted", label: "Devis accepté", audience: "both" },
  { id: "quote_refused", label: "Devis refusé", audience: "both" },
  { id: "new_message", label: "Nouveau message", audience: "both" },
  { id: "document_requested", label: "Document demandé", audience: "both" },
  { id: "document_submitted", label: "Document déposé", audience: "both" },
  { id: "invitation_accepted", label: "Invitation acceptée", audience: "both" },
  { id: "gallery_available", label: "Galerie disponible", audience: "couple" },
  { id: "contract_sent", label: "Contrat à signer", audience: "both" },
  { id: "contract_signed", label: "Contrat signé", audience: "both" },
  { id: "trial", label: "Essai et fin d'essai", audience: "vendor", lockedEmail: true },
  { id: "billing", label: "Abonnement et paiement", audience: "vendor", lockedEmail: true },
  { id: "beta_feedback", label: "Avis des testeurs", audience: "vendor", lockedEmail: true },
] as const;

export type NotificationEventId = (typeof NOTIFICATION_EVENTS)[number]["id"];

export type NotificationPref = {
  eventType: NotificationEventId;
  inApp: boolean;
  email: boolean;
};

export function defaultNotificationPref(eventType: NotificationEventId): NotificationPref {
  return { eventType, inApp: true, email: true };
}

export function isNotificationEvent(value: string): value is NotificationEventId {
  return NOTIFICATION_EVENTS.some((event) => event.id === value);
}

export const EMAIL_FOOTER_NOTE =
  "Vous recevez cet e-mail en raison de votre utilisation de Ringlink.";

export const CONTRACT_EMAIL_LOCK =
  "Ces e-mails sont nécessaires au suivi de votre abonnement et restent activés.";
