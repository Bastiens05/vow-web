/** Adresses publiques. Le support est un alias de la boîte de contact. */
export const CONTACT = {
  contact: "contact@ringlink.fr",
  support: "support@ringlink.fr",
} as const;

export const CONTACT_EMAIL = CONTACT.contact;
export const SUPPORT_EMAIL = CONTACT.support;

export const CONTACT_MAILTO = `mailto:${CONTACT_EMAIL}`;
export const SUPPORT_MAILTO = `mailto:${SUPPORT_EMAIL}`;

export function supportMessage(text: string): string {
  const trimmed = text.trim();
  if (trimmed.includes(SUPPORT_EMAIL)) return trimmed;
  const base = trimmed.replace(/[.。]\s*$/, "");
  return `${base}. Si cela continue, écrivez à ${SUPPORT_EMAIL}.`;
}
