/** Adresse publique unique. */
export const CONTACT = {
  contact: "contact@ringlink.fr",
  support: "contact@ringlink.fr",
} as const;

export const CONTACT_EMAIL = CONTACT.contact;
export const SUPPORT_EMAIL = CONTACT.contact;

export const CONTACT_MAILTO = `mailto:${CONTACT_EMAIL}`;
export const SUPPORT_MAILTO = CONTACT_MAILTO;

export function supportMessage(text: string): string {
  const trimmed = text.trim();
  if (trimmed.includes(CONTACT_EMAIL)) return trimmed;
  const base = trimmed.replace(/[.。]\s*$/, "");
  return `${base}. Si cela continue, écrivez à ${CONTACT_EMAIL}.`;
}
