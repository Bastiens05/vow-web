import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireSession } from "@/server/session";
import { RdvFallbacks, RdvNote, RdvSaveForm } from "@/components/rdv/rdv-extras";
import { loadRdvAnswer } from "@/server/rdv-answers";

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
  { theme: "Formule envisagée", title: "Quelle formule choisir ?", formula: true },
];

const THEMES = [...new Set(QUESTIONS.map((question) => question.theme))];
const SHORT: Record<string, string> = {
  "Les mariés": "Mariés",
  "Date et lieux": "Lieux",
  Invités: "Invités",
  Déroulé: "Déroulé",
  "Style et envies": "Style",
  Budget: "Budget",
  "Autres prestataires": "Prestataires",
  Photographie: "Photo",
  "Formule envisagée": "Formule",
};

const PLANS = [
  { name: "Essentielle", price: "1 400 €", specs: "4 heures · Env. 150 photos · Livraison : 6 semaines" },
  { name: "Journée", price: "2 200 €", specs: "8 heures · Env. 350 photos · Livraison : 6 semaines" },
  { name: "Prestige", price: "3 100 €", specs: "12 heures · Env. 500 photos · Livraison : 8 semaines" },
];

export default async function FirstMeetingPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const session = await requireSession();
  if (session.profile.role !== "vendor") redirect("/espace");
  const index = Math.min(QUESTIONS.length - 1, Math.max(0, Number((await searchParams).q ?? "1") - 1));
  const question = QUESTIONS[index]!;
  const next = Math.min(QUESTIONS.length, index + 2);
  const themeIndex = THEMES.indexOf(question.theme);
  const saved = session.vendor ? await loadRdvAnswer(session.vendor.id, index + 1) : { fallback: "", note: "" };

  return (
    <div className="mq-rdv">
      <div className="rdv">
        <div className="top">
          <Link className="back" href="/espace/mariages/nouveau">
            <span className="round">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M19 12H5M12 19l-7-7 7-7" />
              </svg>
            </span>
            Nouveau mariage
          </Link>
          <span className="saved">Enregistré</span>
        </div>
        <section className={`flow${question.formula ? " formula-flow" : ""}`}>
          <div className="progress">
            <div className="progress-line">
              <span>{question.theme}</span>
              <span>
                {index + 1} / {QUESTIONS.length}
              </span>
            </div>
            <nav className="theme-progress" aria-label="Progression par thème">
              {THEMES.map((theme, themePos) => {
                const first = QUESTIONS.findIndex((item) => item.theme === theme) + 1;
                const current = theme === question.theme;
                const done = themePos < themeIndex ? 100 : current ? 40 : 0;
                return (
                  <Link
                    key={theme}
                    className={`theme-step${current ? " is-current" : ""}`}
                    href={`/premier-rdv?q=${first}`}
                    aria-current={current ? "step" : undefined}
                  >
                    <span className="theme-label desktop-theme">{theme}</span>
                    <span className="theme-label mobile-theme">{SHORT[theme] ?? theme}</span>
                    <span className="theme-track">
                      <span style={{ width: `${done}%` }} />
                    </span>
                  </Link>
                );
              })}
            </nav>
          </div>
          <h1>{question.title}</h1>
          {question.formula ? (
            <>
              <div className="formula-choices">
                {PLANS.map((plan) => (
                  <Link key={plan.name} className={`choice formula-choice${plan.name === "Journée" ? " selected" : ""}`} href={`/premier-rdv?q=${next}`}>
                    <span>{plan.name}</span>
                    <span className="fp">{plan.price}</span>
                    <span className="specs">
                      <small>{plan.specs}</small>
                    </span>
                  </Link>
                ))}
              </div>
              <div className="formula-lower">
                <div>
                  <div className="opt-title">Options</div>
                  <div className="opt">
                    <span className="oname">Album</span>
                    <span className="oprice">+ 450 €</span>
                  </div>
                </div>
                <div className="total-box">
                  <div className="opt-title">Total estimatif</div>
                  <div className="amount">2 650 €</div>
                  <div className="tax">TVA non applicable, art. L.233-3 du CIBS</div>
                </div>
              </div>
            </>
          ) : question.fields ? (
            <form id="rdv-fields" action="/premier-rdv" className="fields">
              <input type="hidden" name="q" value={String(next)} />
              {question.fields.map((field) => (
                <label key={field} className="field">
                  {field}
                  <input name={field} />
                </label>
              ))}
            </form>
          ) : (
            <div className="choices">
              {(question.choices ?? []).map((choice) => (
                <Link key={choice} className="choice" href={`/premier-rdv?q=${next}`}>
                  {choice}
                </Link>
              ))}
            </div>
          )}
          <RdvSaveForm key={`save-${index + 1}`} question={index + 1} />
          <RdvFallbacks key={`fallbacks-${index + 1}`} question={index + 1} initialFallback={saved.fallback} initialNote={saved.note} />
          <RdvNote key={`note-${index + 1}`} question={index + 1} initialNote={saved.note} fallback={saved.fallback} />
          <div className="nav">
            <div style={{ display: "flex", gap: 20, alignItems: "center" }}>
              <Link className="link" href={index === 0 ? "/espace/mariages/nouveau" : `/premier-rdv?q=${index}`}>
                Précédent
              </Link>
              <Link className="link" href="/premier-rdv?q=21">
                Résumé
              </Link>
            </div>
            {question.fields ? (
              <button className="btn" type="submit" form="rdv-fields">
                Suivant
              </button>
            ) : (
              <Link className="btn" href={`/premier-rdv?q=${next}`}>
                {index === QUESTIONS.length - 1 ? "Terminer" : "Suivant"}
              </Link>
            )}
          </div>
          <div className="footer-mini">
            <Link className="link underline" href="/confidentialite">
              Informations sur les données
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
