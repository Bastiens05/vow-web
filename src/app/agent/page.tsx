import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { StudioShell } from "@/components/studio/studio-shell";
import { ValidationList } from "@/components/studio/validation-list";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "Agent" };

const ITEMS = [
  { id: "demande", title: "Demande de devis", detail: "Une demande est arrivée. L'agent a préparé une réponse. Rien ne part sans votre validation." },
  { id: "mail", title: "Mail client", detail: "Un brouillon attend votre relecture, même si vous n'êtes pas sur un mariage." },
  { id: "contrat", title: "Contrat", detail: "Le contrat est prêt à relire. L'envoi reste bloqué tant que vous n'avez pas validé." },
  { id: "devis", title: "Devis", detail: "Une proposition de devis est prête. Le devis n'est pas obligatoire, l'information précontractuelle l'est." },
  { id: "facture", title: "Facture", detail: "Les mentions de la facture sont à vérifier avant tout envoi." },
  { id: "galerie", title: "Galerie", detail: "Le travail terminé peut être publié dans l'espace des mariés après votre validation." },
  { id: "contenu", title: "Contenu réseaux", detail: "Un brouillon de publication attend votre accord. L'accord des mariés ne couvre pas les invités reconnaissables." },
  { id: "echeance", title: "Échéance URSSAF", detail: "La déclaration de la période est à préparer, même si le chiffre encaissé est nul." },
];

export default async function AgentPage() {
  const session = await requireSession();
  if (session.profile.role !== "vendor") redirect("/espace");
  return (
    <StudioShell
      eyebrow="Espace prestataire"
      title="Agent"
      description="Il suit l'activité au quotidien : demandes, mails, contrats, devis, factures, galeries, contenus et échéances. Il prévient comme un message. Vous validez avant tout envoi."
    >
      <ValidationList items={ITEMS} actionLabel="Valider" />
    </StudioShell>
  );
}
