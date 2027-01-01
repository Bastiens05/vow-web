import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "Premier rendez-vous" };

const QUESTIONS = [
  { title: "Comment s'appellent-ils ?", choices: ["Je note les prénoms", "Pas encore"] },
  { title: "Quelle est la date du mariage ?", choices: ["Date connue", "Pas encore"] },
  { title: "Où se déroule la journée ?", choices: ["Lieu connu", "Pas encore"] },
  { title: "Combien d'invités sont prévus ?", choices: ["Moins de 80", "80 à 120", "Plus de 120"] },
  { title: "Quel budget photo envisagent-ils ?", choices: ["À préciser", "Pas encore"] },
  { title: "Ont-ils déjà choisi un lieu ?", choices: ["Oui", "Non"] },
  { title: "Y a-t-il une cérémonie laïque ?", choices: ["Oui", "Non"] },
  { title: "Les préparatifs doivent-ils être photographiés ?", choices: ["Oui, les deux mariés", "Un seul des mariés", "Non"] },
  { title: "Souhaitent-ils une séance couple ?", choices: ["Oui", "Non"] },
  { title: "Quelle durée de prise de vue souhaitez-vous ?", choices: ["4 heures", "8 heures", "10 heures", "12 heures ou plus"] },
  { title: "Un album est-il souhaité ?", choices: ["Oui, un album", "Plusieurs albums", "Des tirages seulement", "Non"] },
  { title: "Un second photographe est-il prévu ?", choices: ["Oui, toute la journée", "Oui, quelques heures", "Non"] },
  { title: "Quel style de photos aiment-ils ?", choices: ["Reportage spontané", "Portraits posés", "Noir et blanc", "Couleurs douces"] },
  { title: "Qu'aimeraient-ils éviter ?", choices: ["Poses trop mises en scène", "Flash trop présent", "Retouches trop fortes", "Rien en particulier"] },
  { title: "Quels prestataires sont déjà choisis ?", choices: ["Vidéaste", "Wedding planner", "Traiteur", "Aucun pour le moment"] },
  { title: "Le lieu impose-t-il des contraintes ?", choices: ["Pas de flash", "Déplacements limités", "Aucune contrainte"] },
  { title: "À quelle heure commencent les préparatifs ?", choices: ["Matin", "À préciser"] },
  { title: "À quelle heure est la cérémonie ?", choices: ["Après-midi", "À préciser"] },
  { title: "Y a-t-il un vin d'honneur ?", choices: ["Oui", "Non"] },
  { title: "À quelle heure est le dîner ?", choices: ["Soir", "À préciser"] },
  { title: "Quelle formule choisir ?", choices: ["Essentielle", "Journée", "Prestige"] },
];

export default async function FirstMeetingPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const session = await requireSession();
  if (session.profile.role !== "vendor") redirect("/espace");
  const index = Math.min(QUESTIONS.length - 1, Math.max(0, Number((await searchParams).q ?? "1") - 1));
  const question = QUESTIONS[index]!;
  const next = Math.min(QUESTIONS.length, index + 2);
  return (
    <div className="mq-rdv" style={{ minHeight: "100dvh", background: "#f5f1e8", color: "#1f2a22" }}>
      <div style={{ maxWidth: 860, margin: "0 auto", padding: "28px 24px 48px" }}>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <Link href="/espace/mariages/nouveau">← Nouveau mariage</Link>
          <span>Enregistré</span>
        </div>
        <p style={{ marginTop: 36, textAlign: "right" }}>
          {index + 1} / {QUESTIONS.length}
        </p>
        <h1 style={{ fontWeight: 300, fontSize: 42, lineHeight: 1.15, margin: "18px 0 28px" }}>{question.title}</h1>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          {question.choices.map((choice) => (
            <Link
              key={choice}
              href={`/premier-rdv?q=${next}`}
              style={{ background: "#fff", borderRadius: 16, padding: "18px 16px", minHeight: 64, display: "flex", alignItems: "center" }}
            >
              {choice}
            </Link>
          ))}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: 36 }}>
          <Link href={index === 0 ? "/espace/mariages/nouveau" : `/premier-rdv?q=${index}`}>Précédent</Link>
          <Link href={`/premier-rdv?q=${next}`} style={{ background: "#6b7f62", color: "#fff", borderRadius: 999, padding: "12px 22px" }}>
            Suivant
          </Link>
        </div>
      </div>
    </div>
  );
}
