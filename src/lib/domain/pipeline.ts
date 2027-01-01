export type LeadPipelineInput = {
  status: string;
  weddingId: string | null;
  quoteStatuses: readonly string[];
};

/** Affichage du suivi : Nouveau / En discussion / Premier RDV / Devis envoyé, puis Gagné / Perdu. */
export function leadPipelineStatus(input: LeadPipelineInput): string {
  if (input.status === "perdue") return "perdue";
  if (input.quoteStatuses.some((status) => status === "accepted" || status === "signed" || status === "invoiced")) {
    return "gagnee";
  }
  if (input.quoteStatuses.some((status) => status === "sent")) return "devis_envoye";
  if (input.weddingId) return "premier_rdv";
  if (input.status === "en_discussion" || input.status === "gagnee") return "en_discussion";
  return "nouvelle";
}

export function leadPipelineLabel(status: string): string {
  if (status === "en_discussion") return "En discussion";
  if (status === "premier_rdv") return "Premier RDV";
  if (status === "devis_envoye") return "Devis envoyé";
  if (status === "gagnee") return "Gagnée";
  if (status === "perdue") return "Perdue";
  return "Nouvelle demande";
}

export const LEAD_PIPELINE_STATUSES = ["nouvelle", "en_discussion", "premier_rdv", "devis_envoye", "gagnee", "perdue"] as const;

export const LEAD_PIPELINE_STORED_STATUSES = ["nouvelle", "en_discussion", "gagnee", "perdue"] as const;
