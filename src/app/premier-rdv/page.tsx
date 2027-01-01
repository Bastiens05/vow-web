import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "Premier rendez-vous" };

const QUESTIONS = [
  { theme: "Les mariés", title: "Comment s'appellent les mariés ?", fields: ["Prénom 1", "Prénom 2"] },
  { theme: "Les mariés", title: "Comment les contacter ?", fields: ["E-mail", "Téléphone"] },
  { theme: "Les mariés", title: "Comment vous ont-ils connu ?", choices: ["Recommandation", "Réseaux sociaux", "Site internet", "Salon du mariage"] },
  { theme: "Date et lieux", title: "Quand se marient-ils ?", fields: ["Date ou période"] },
  { theme: "Date et lieux", title: "Où aura lieu la cérémonie ?", fields: ["Commune ou lieu"] },
  { theme: "Date et lieux", title: "Où aura lieu la réception ?", fields: ["Commune ou lieu"] },
  { theme: "Invités", title: "Combien d'invités attendent-ils ?", choices: ["Moins de 50", "50 à 100", "100 à 150", "Plus de 150"] },
  { theme: "Déroulé", title: "Quels moments sont prévus ?", choices: ["Préparatifs", "Cérémonie", "Vin d'honneur", "Dîner"] },
  { theme: "Style et envies", title: "Quelle ambiance souhaitent-ils ?", choices: ["Naturelle et spontanée", "Élégante", "Intimiste", "Festive"] },
  { theme: "Budget", title: "Quel budget prévoient-ils pour les photos ?", choices: ["Moins de 1 500 €", "1 500 à 2 500 €", "2 500 à 3 500 €", "Plus de 3 500 €"] },
  { theme: "Autres prestataires", title: "Quels prestataires ont-ils déjà choisis ?", choices: ["Vidéaste", "Wedding planner", "Traiteur", "Aucun pour le moment"] },
  { theme: "Photographie", title: "Quelle durée de prise de vue souhaitez-vous ?", choices: ["4 heures", "8 heures", "10 heures", "12 heures ou plus"] },
  { theme: "Photographie", title: "Faut-il photographier les préparatifs ?", choices: ["Oui, les deux mariés", "Un seul des mariés", "Non"] },
  { theme: "Photographie", title: "Souhaitez-vous une séance couple avant le mariage ?", choices: ["Oui", "Non"] },
  { theme: "Photographie", title: "Quelle cérémonie est prévue ?", choices: ["Cérémonie laïque", "Cérémonie religieuse", "Les deux", "Mairie uniquement"] },
  { theme: "Photographie", title: "Le lieu impose-t-il des contraintes pour les photos ?", choices: ["Pas de flash", "Déplacements limités", "Aucune contrainte"] },
  { theme: "Photographie", title: "Souhaitez-vous un album photo ?", choices: ["Oui, un album", "Plusieurs albums", "Des tirages seulement", "Non"] },
  { theme: "Photographie", title: "Souhaitez-vous un second photographe ?", choices: ["Oui, toute la journée", "Oui, quelques heures", "Non"] },
  { theme: "Photographie", title: "Quel style de photos aimez-vous ?", choices: ["Reportage spontané", "Portraits posés", "Noir et blanc", "Couleurs douces"] },
  { theme: "Photographie", title: "Qu'aimeriez-vous éviter sur les photos ?", choices: ["Poses trop mises en scène", "Flash trop présent", "Rien en particulier"] },
  { theme: "Formule envisagée", title: "Quelle formule choisir ?", choices: ["Essentielle", "Journée", "Prestige"] },
];

const THEMES = [...new Set(QUESTIONS.map((question) => question.theme))];

export default async function FirstMeetingPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const session = await requireSession();
  if (session.profile.role !== "vendor") redirect("/espace");
  const index = Math.min(QUESTIONS.length - 1, Math.max(0, Number((await searchParams).q ?? "1") - 1));
  const question = QUESTIONS[index]!;
  const next = Math.min(QUESTIONS.length, index + 2);
  return (
    <div style={{ minHeight: "100dvh", background: "#f5f1e8", color: "#1f2a22" }}>
      <div style={{ maxWidth: 860, margin: "0 auto", padding: "28px 24px 48px" }}>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <Link href="/espace/mariages/nouveau">← Nouveau mariage</Link>
          <span>Enregistré</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: 28, color: "#5f6e65", fontSize: 14 }}>
          <span>{question.theme}</span>
          <span>
            {index + 1} / {QUESTIONS.length}
          </span>
        </div>
        <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
          {THEMES.map((theme) => (
            <span
              key={theme}
              style={{
                flex: 1,
                height: 3,
                borderRadius: 99,
                background: theme === question.theme ? "#6b7f62" : "rgba(31,42,34,.12)",
              }}
            />
          ))}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 8, marginTop: 8, color: "#5f6e65", fontSize: 12 }}>
          {THEMES.map((theme) => (
            <span key={theme}>{theme}</span>
          ))}
        </div>
        <h1 style={{ fontWeight: 300, fontSize: 42, lineHeight: 1.15, margin: "28px 0" }}>{question.title}</h1>
        {question.fields ? (
          <form action="/premier-rdv" style={{ display: "grid", gap: 12 }}>
            <input type="hidden" name="q" value={String(next)} />
            {question.fields.map((field) => (
              <label key={field} style={{ display: "grid", gap: 6 }}>
                {field}
                <input name={field} style={{ minHeight: 52, borderRadius: 14, border: "1px solid rgba(31,42,34,.12)", padding: "0 14px", background: "#fff" }} />
              </label>
            ))}
            <button type="submit" style={{ justifySelf: "end", background: "#6b7f62", color: "#fff", border: 0, borderRadius: 999, padding: "12px 22px" }}>
              Suivant
            </button>
          </form>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            {(question.choices ?? []).map((choice) => (
              <Link
                key={choice}
                href={`/premier-rdv?q=${next}`}
                style={{ background: "#fff", borderRadius: 16, padding: "18px 16px", minHeight: 64, display: "flex", alignItems: "center" }}
              >
                {choice}
              </Link>
            ))}
          </div>
        )}
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: 36 }}>
          <Link href={index === 0 ? "/espace/mariages/nouveau" : `/premier-rdv?q=${index}`}>Précédent</Link>
          <Link href="/premier-rdv?q=21">Résumé</Link>
        </div>
      </div>
    </div>
  );
}
