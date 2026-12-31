export const PREVIEW_WORK_KEY = "ringlink.preview.work";

export const SCENARIO_STEPS = [
  "idle",
  "consulted",
  "recorded",
  "ticket",
  "matched",
  "validated",
  "prepared",
] as const;

export type ScenarioStep = (typeof SCENARIO_STEPS)[number];

export const TICKET_SOURCES = ["photo", "mail", "receipt"] as const;
export type TicketSource = (typeof TICKET_SOURCES)[number];

export type PreviewWork = {
  scenario: ScenarioStep;
  ticketSource: TicketSource | null;
  validatedActions: string[];
  preparedConnections: string[];
};

export type AgentAction = {
  id: string;
  title: string;
  did: string;
  waiting: string;
  href: string;
};

export type EntrustedAccount = {
  id: string;
  label: string;
  detail: string;
  consultationOnly: boolean;
};

export const AGENT_AI_NOTICE =
  "L'agent sera bientôt activé. Il préparera les devis, les factures, les contrats et la déclaration URSSAF. Rien ne part sans votre validation.";

export function comptaSendHint(ready: string[], missing: string[]): string {
  if (missing.length === 1) return `Pièce manquante : ${missing[0]}.`;
  if (missing.length > 1) return `Pièces manquantes : ${missing.join(", ")}.`;
  if (ready.length === 0) return "Ajoutez vos premières pièces.";
  return "Les pièces du mois sont prêtes. Rien ne part sans votre validation.";
}

export const AGENT_ACTIONS: AgentAction[] = [
  {
    id: "demande",
    title: "Demande de devis",
    did: "L'agent a préparé une réponse pendant que vous étiez ailleurs.",
    waiting: "Rien ne part sans votre validation.",
    href: "/demandes",
  },
  {
    id: "mail",
    title: "Mail client",
    did: "L'agent a rédigé un brouillon. Le suivi continue hors jour de mariage.",
    waiting: "Le mail reste ici tant que vous n'avez pas validé.",
    href: "/messages",
  },
  {
    id: "contrat",
    title: "Contrat",
    did: "L'agent a préparé le contrat à relire.",
    waiting: "L'envoi reste bloqué tant que vous n'avez pas validé.",
    href: "/dossiers",
  },
  {
    id: "devis",
    title: "Devis",
    did: "L'agent a préparé une proposition. Le devis n'est pas obligatoire, l'information précontractuelle l'est.",
    waiting: "Les CGV restent à fournir à un particulier avant le contrat.",
    href: "/dossiers",
  },
  {
    id: "facture",
    title: "Facture",
    did: "L'agent a préparé la facture et ses mentions.",
    waiting: "Les mentions restent à vérifier avant tout envoi.",
    href: "/tresorerie",
  },
  {
    id: "galerie",
    title: "Galerie",
    did: "L'agent a préparé la publication du travail terminé dans l'espace des mariés.",
    waiting: "La galerie privée reste distincte d'une publication publique.",
    href: "/galerie",
  },
  {
    id: "contenu",
    title: "Contenu réseaux",
    did: "L'agent a préparé un brouillon de publication.",
    waiting: "L'accord des mariés ne couvre pas les invités reconnaissables. Un enfant demande l'accord écrit de ses parents.",
    href: "/marketing",
  },
  {
    id: "echeance",
    title: "Échéance URSSAF",
    did: "L'agent a préparé la déclaration de la période, même si le chiffre encaissé est nul.",
    waiting: "Rien n'est déclaré ni payé sans votre validation.",
    href: "/comptabilite#urssaf",
  },
];

export const ENTRUSTED_ACCOUNTS: EntrustedAccount[] = [
  {
    id: "mail",
    label: "Mail",
    detail: "L'agent pourra consulter les messages confiés, puis vous soumettre ce qu'il a préparé.",
    consultationOnly: false,
  },
  {
    id: "banque",
    label: "Banque professionnelle",
    detail: "Consultation uniquement. Aucun paiement, aucun virement.",
    consultationOnly: true,
  },
  {
    id: "tickets",
    label: "Tickets et frais",
    detail: "Les justificatifs arrivent par photo, mail ou reçu électronique.",
    consultationOnly: false,
  },
  {
    id: "urssaf",
    label: "Portail URSSAF",
    detail: "Consultation pour préparer la déclaration. Rien n'est transmis.",
    consultationOnly: true,
  },
];

export const STATEMENT_LINES = [
  { id: "virement", label: "Virement Léa & Hugo", amount: "+ 1 200,00 €", note: "Acompte" },
  { id: "peage", label: "Péage A10", amount: "− 12,40 €", note: "Ticket absent du relevé" },
  { id: "disque", label: "Achat disque", amount: "− 89,00 €", note: "Justificatif manquant" },
] as const;

export function emptyPreviewWork(): PreviewWork {
  return {
    scenario: "idle",
    ticketSource: null,
    validatedActions: [],
    preparedConnections: [],
  };
}

export function isScenarioStep(value: string): value is ScenarioStep {
  return (SCENARIO_STEPS as readonly string[]).includes(value);
}

export function isTicketSource(value: string): value is TicketSource {
  return (TICKET_SOURCES as readonly string[]).includes(value);
}

export function ticketSourceLabel(source: TicketSource): string {
  if (source === "photo") return "Photo";
  if (source === "mail") return "Mail";
  return "Reçu électronique";
}

export function readPreviewWork(raw: string | null): PreviewWork {
  if (!raw) return emptyPreviewWork();
  try {
    const parsed = JSON.parse(raw) as Partial<PreviewWork>;
    return {
      scenario: typeof parsed.scenario === "string" && isScenarioStep(parsed.scenario) ? parsed.scenario : "idle",
      ticketSource:
        typeof parsed.ticketSource === "string" && isTicketSource(parsed.ticketSource) ? parsed.ticketSource : null,
      validatedActions: Array.isArray(parsed.validatedActions)
        ? parsed.validatedActions.filter((item): item is string => typeof item === "string")
        : [],
      preparedConnections: Array.isArray(parsed.preparedConnections)
        ? parsed.preparedConnections.filter((item): item is string => typeof item === "string")
        : [],
    };
  } catch {
    return emptyPreviewWork();
  }
}

export function consultAccount(work: PreviewWork): PreviewWork {
  if (work.scenario !== "idle") return work;
  return { ...work, scenario: "consulted" };
}

export function recordToll(work: PreviewWork): PreviewWork {
  if (work.scenario !== "consulted") return work;
  return { ...work, scenario: "recorded" };
}

export function receiveTicket(work: PreviewWork, source: TicketSource): PreviewWork {
  if (work.scenario !== "recorded") return work;
  return { ...work, scenario: "ticket", ticketSource: source };
}

export function matchTicket(work: PreviewWork): PreviewWork {
  if (work.scenario !== "ticket") return work;
  return { ...work, scenario: "matched" };
}

export function validateMatch(work: PreviewWork): PreviewWork {
  if (work.scenario !== "matched") return work;
  return { ...work, scenario: "validated" };
}

export function prepareAccountantSend(work: PreviewWork): PreviewWork {
  if (work.scenario !== "validated" && work.scenario !== "prepared") return work;
  return { ...work, scenario: "prepared" };
}

export function resetScenario(work: PreviewWork): PreviewWork {
  return { ...work, scenario: "idle", ticketSource: null };
}

export function validateAction(work: PreviewWork, id: string): PreviewWork {
  if (work.validatedActions.includes(id)) return work;
  return { ...work, validatedActions: [...work.validatedActions, id] };
}

export function prepareConnection(work: PreviewWork, id: string): PreviewWork {
  if (work.preparedConnections.includes(id)) return work;
  return { ...work, preparedConnections: [...work.preparedConnections, id] };
}

export function scenarioReached(step: ScenarioStep, target: ScenarioStep): boolean {
  return SCENARIO_STEPS.indexOf(step) >= SCENARIO_STEPS.indexOf(target);
}

export function readyPieces(work: PreviewWork): string[] {
  const pieces: string[] = [];
  if (scenarioReached(work.scenario, "consulted")) pieces.push("Relevé du compte professionnel");
  if (scenarioReached(work.scenario, "validated")) pieces.push("Ticket de péage rapproché");
  return pieces;
}

export function missingPieces(work: PreviewWork): string[] {
  if (work.scenario === "idle" || scenarioReached(work.scenario, "ticket")) return [];
  return ["Ticket du péage A10"];
}

export function agentActionsFor(photo: boolean): AgentAction[] {
  if (photo) return AGENT_ACTIONS;
  return AGENT_ACTIONS.filter((item) => item.id !== "galerie");
}
