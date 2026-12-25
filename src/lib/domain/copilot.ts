export const COPILOT_ACTIONS = [
  { id: "messages", label: "Résumer les messages" },
  { id: "reply", label: "Proposer une réponse au couple" },
  { id: "quote", label: "Préparer un brouillon de devis" },
  { id: "todo", label: "Lister ce qui reste avant le Jour J" },
] as const;

export type CopilotActionId = (typeof COPILOT_ACTIONS)[number]["id"];

export const COPILOT_SESSION_LIMIT = 20;
export const COPILOT_DEMO_NOTE = "Exemple de démonstration. Aucun modèle n'a été appelé.";
export const COPILOT_PRO_NOTE =
  "Le copilote fait partie de l'offre Pro, essai compris. Il propose, et rien n'est envoyé ni enregistré sans votre validation.";

export function isCopilotAction(value: string): value is CopilotActionId {
  return COPILOT_ACTIONS.some((action) => action.id === value);
}

export function copilotDraftKey(weddingId: string, vendorUserId: string): string {
  return `vow-draft:${weddingId}:${vendorUserId}`;
}

/** Lit le brouillon puis l'efface, pour qu'un rechargement ne le replace pas. */
export function consumeCopilotDraft(
  storage: { getItem(key: string): string | null; removeItem(key: string): void },
  weddingId: string,
  vendorUserId: string,
): string | null {
  const key = copilotDraftKey(weddingId, vendorUserId);
  const stored = storage.getItem(key)?.trim() ?? "";
  if (!stored) return null;
  storage.removeItem(key);
  return stored;
}

export function copilotAiKey(): string | null {
  const key = process.env.AI_GATEWAY_API_KEY || process.env.VERCEL_OIDC_TOKEN || "";
  return key.trim() ? key : null;
}

export function demoCopilotPreview(action: CopilotActionId, weddingTitle: string): { title: string; body: string; draft?: string; amount?: string } {
  if (action === "messages") {
    return {
      title: "Résumé des messages",
      body: `${weddingTitle} : le couple a confirmé l'horaire d'arrivée et attend encore le détail du devis. Aucun message urgent.`,
    };
  }
  if (action === "reply") {
    const draft = "Bonjour, merci pour votre message. Je vous envoie le devis mis à jour dès que les horaires sont confirmés.";
    return { title: "Réponse proposée", body: draft, draft };
  }
  if (action === "quote") {
    return {
      title: "Brouillon de devis",
      body: "Prestation photo du mariage, couverture de la préparation jusqu'à la soirée.",
      draft: "Prestation photo du mariage",
      amount: "2400",
    };
  }
  return {
    title: "Avant le Jour J",
    body: "Confirmer les horaires avec le couple.\nRelire le devis envoyé.\nVérifier le lieu et l'accès le matin.",
  };
}

const hits = new Map<string, { count: number; resetAt: number }>();

export function takeCopilotTurn(userId: string, now = Date.now()): boolean {
  const current = hits.get(userId);
  if (!current || current.resetAt <= now) {
    hits.set(userId, { count: 1, resetAt: now + 60 * 60 * 1000 });
    return true;
  }
  if (current.count >= COPILOT_SESSION_LIMIT) return false;
  current.count += 1;
  return true;
}
