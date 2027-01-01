import { requireSession } from "@/server/session";

export async function GET() {
  const session = await requireSession();
  const body = [
    "Registre des traitements — Ringlink",
    `Compte : ${session.profile.full_name}`,
    "",
    "Traitements réalisés pour le compte du prestataire :",
    "- Gestion des couples, devis, contrats et factures",
    "- Messagerie et documents reçus",
    "- Galeries et livraisons",
    "- Journal de l'agent, conservé 12 mois",
    "",
    "Sous-traitants : Vercel, Supabase, Resend, Stripe, Vercel AI Gateway et Google.",
    "Les transferts hors Union européenne sont décrits dans la politique de confidentialité.",
  ].join("\n");
  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Content-Disposition": 'attachment; filename="registre-des-traitements.txt"',
    },
  });
}
