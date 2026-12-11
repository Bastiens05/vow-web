import { CONTACT_EMAIL } from "@/lib/contact";

export function coupleInviteContent(input: { inviterName: string; url: string }) {
  const who = input.inviterName.trim() || "Votre prestataire";
  return {
    subject: `${who} vous invite sur Ringlink`,
    heading: "Votre espace est prêt",
    body: "Ringlink est gratuit pour vous.",
    buttonLabel: "Ouvrir mon espace",
    buttonUrl: input.url,
    footer: `Vous recevez cet e-mail parce que ${who} vous a invités. ${CONTACT_EMAIL}`,
  };
}
