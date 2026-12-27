import type { VendorCategory } from "./categories";
import { canDeliver } from "./trades";

export const AGENT_SCOPE = [
  "Demandes",
  "Mails",
  "Contrats",
  "Devis",
  "Factures",
  "Galeries",
  "Contenus",
  "Échéances",
] as const;

export const AGENT_ROLE =
  "L'agent gère toute votre activité professionnelle, en permanence. Il prépare, suit et propose. Il vous prévient comme un message. Rien n'est envoyé à un tiers sans votre validation.";

export const AGENT_ALWAYS =
  "Le suivi continue même quand vous êtes chez vous et que vous faites autre chose. Un mariage en cours ne l'arrête pas.";

export type AgentPreviewItem = {
  id: string;
  title: string;
  detail: string;
  when: string;
};

export const AGENT_INBOX: AgentPreviewItem[] = [
  {
    id: "demande",
    title: "Demande de devis",
    detail: "Une demande est arrivée pendant que vous étiez ailleurs. L'agent a préparé une réponse. Rien ne part sans votre validation.",
    when: "Aujourd'hui, 9 h 12",
  },
  {
    id: "mail",
    title: "Mail client",
    detail: "Un brouillon attend votre relecture. Le suivi continue hors jour de mariage.",
    when: "Aujourd'hui, 8 h 40",
  },
  {
    id: "contrat",
    title: "Contrat",
    detail: "Le contrat est prêt à relire. L'envoi reste bloqué tant que vous n'avez pas validé.",
    when: "Hier, 18 h 05",
  },
  {
    id: "devis",
    title: "Devis",
    detail: "Une proposition de devis est prête. Le devis n'est pas obligatoire, l'information précontractuelle l'est.",
    when: "Hier, 16 h 20",
  },
  {
    id: "facture",
    title: "Facture",
    detail: "Les mentions de la facture sont à vérifier avant tout envoi.",
    when: "Hier, 11 h 48",
  },
  {
    id: "galerie",
    title: "Galerie",
    detail: "Le travail terminé peut être publié dans l'espace des mariés après votre validation.",
    when: "Lundi, 19 h 10",
  },
  {
    id: "contenu",
    title: "Contenu réseaux",
    detail: "Un brouillon de publication attend votre accord. L'accord des mariés ne couvre pas les invités reconnaissables.",
    when: "Lundi, 14 h 02",
  },
  {
    id: "echeance",
    title: "Échéance URSSAF",
    detail: "La déclaration de la période est à préparer, même si le chiffre encaissé est nul.",
    when: "Dimanche, 10 h 00",
  },
];

export function isPhotoTrade(category: VendorCategory | null): boolean {
  return canDeliver("vendor", category);
}

export function photographerAgentHomeCopy() {
  return {
    title: "Agent",
    detail: "Suit toute l'activité, même chez vous. Il prévient comme un message.",
    action: "Voir les messages",
  };
}
