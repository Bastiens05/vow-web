export const AGENT_ASSISTANT_DEFAULTS = {
  finances: "Finances",
  prospection: "Prospection",
  contenu: "Contenu",
} as const;

export type AgentDomain = keyof typeof AGENT_ASSISTANT_DEFAULTS;

export type AgentAssistantNames = Record<AgentDomain, string>;

export const AGENT_NAME_MAX = 20;

export const AGENT_DOMAINS: {
  id: AgentDomain;
  domain: string;
  questions: string[];
}[] = [
  {
    id: "finances",
    domain: "Finances",
    questions: [
      "Qui me doit encore de l'argent ?",
      "Combien j'ai encaissé ce mois-ci ?",
      "Où j'en suis du seuil de TVA ?",
    ],
  },
  {
    id: "prospection",
    domain: "Prospection",
    questions: ["Prépare mes relances de la semaine", "Quelles demandes attendent une réponse ?"],
  },
  {
    id: "contenu",
    domain: "Contenu",
    questions: ["Je publie quoi cette semaine ?", "Propose un post pour mon dernier mariage livré"],
  },
];

export function assistantInitial(name: string): string {
  return name.trim().slice(0, 1).toUpperCase() || "?";
}

export function assistantForQuestion(question: string): AgentDomain | null {
  const needle = question.trim().toLowerCase();
  for (const domain of AGENT_DOMAINS) {
    if (domain.questions.some((item) => item.toLowerCase() === needle)) return domain.id;
  }
  return null;
}

/** Trim, 20 caractères, aucun HTML. Un nom vide reprend le nom du domaine. */
export function sanitizeAssistantName(raw: string, domain: AgentDomain): string {
  const stripped = raw.replace(/<[^>]*>/g, "").replace(/[<>]/g, "").trim().slice(0, AGENT_NAME_MAX);
  return stripped || AGENT_ASSISTANT_DEFAULTS[domain];
}

export function resolveAssistantNames(stored: unknown): AgentAssistantNames {
  const source = stored && typeof stored === "object" ? (stored as Record<string, unknown>) : {};
  return {
    finances: sanitizeAssistantName(typeof source.finances === "string" ? source.finances : "", "finances"),
    prospection: sanitizeAssistantName(typeof source.prospection === "string" ? source.prospection : "", "prospection"),
    contenu: sanitizeAssistantName(typeof source.contenu === "string" ? source.contenu : "", "contenu"),
  };
}

export function namesTableMissing(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return error.code === "PGRST205" || error.code === "42P01" || /schema cache|does not exist|Could not find/i.test(error.message ?? "");
}
