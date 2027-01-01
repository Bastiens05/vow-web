export const PHOTO_AUTH_VERSION = "photos-2027-01-01";

export type PhotoUsage = "site" | "social" | "ads";

export type PhotoChoice = {
  authorId: string;
  usageSite: boolean;
  usageSocial: boolean;
  usageAds: boolean;
  none: boolean;
  withdrawnAt: string | null;
};

export function choiceAllows(choice: PhotoChoice | null, usage: PhotoUsage): boolean {
  if (!choice || choice.withdrawnAt || choice.none) return false;
  if (usage === "site") return choice.usageSite;
  if (usage === "social") return choice.usageSocial;
  return choice.usageAds;
}

/** Aucune réponse = aucune publication. Les deux membres doivent avoir accepté l'usage. */
export function weddingAllowsUsage(choices: PhotoChoice[], coupleAuthorIds: string[], usage: PhotoUsage): boolean {
  if (coupleAuthorIds.length === 0) return false;
  const latestByAuthor = new Map<string, PhotoChoice>();
  for (const choice of choices) {
    if (!latestByAuthor.has(choice.authorId)) latestByAuthor.set(choice.authorId, choice);
  }
  return coupleAuthorIds.every((authorId) => choiceAllows(latestByAuthor.get(authorId) ?? null, usage));
}

export function photoAuthFingerprint(text: string): string {
  let hash = 0;
  for (let index = 0; index < text.length; index += 1) {
    hash = (hash * 31 + text.charCodeAt(index)) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}
