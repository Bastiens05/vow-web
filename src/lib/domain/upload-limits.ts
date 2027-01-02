/** Plafond Vercel des fonctions : au-delà, la plateforme répond 413 avant la route. */
export const FUNCTION_REQUEST_MAX_BYTES = Math.floor(4.5 * 1024 * 1024);

export const FUNCTION_REQUEST_MAX_LABEL = "4,5 Mo";

export function tooHeavyMessage(maxLabel = FUNCTION_REQUEST_MAX_LABEL): string {
  return `Fichier trop lourd (max ${maxLabel})`;
}

export function requestBodyTooLarge(byteLength: number, maxBytes = FUNCTION_REQUEST_MAX_BYTES): boolean {
  return byteLength > maxBytes;
}

export async function readApiJson<T>(response: Response, tooHeavy = tooHeavyMessage()): Promise<T & { error?: string }> {
  if (response.status === 413) return { error: tooHeavy } as T & { error?: string };
  const text = await response.text();
  if (!text.trim()) {
    return { error: response.ok ? "Réponse vide." : `La requête a échoué (${response.status}).` } as T & { error?: string };
  }
  try {
    return JSON.parse(text) as T & { error?: string };
  } catch {
    return {
      error: response.status === 413 ? tooHeavy : `La requête a échoué (${response.status}).`,
    } as T & { error?: string };
  }
}
