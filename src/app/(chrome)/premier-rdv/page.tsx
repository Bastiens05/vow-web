import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireSession } from "@/server/session";
import { RdvFallbacks, RdvNote, RdvSaveForm } from "@/components/rdv/rdv-extras";
import { loadAllRdvAnswers, loadRdvAnswer } from "@/server/rdv-answers";
import { loadVendorCatalog } from "@/server/offer-catalog";
import { finishPremierRdv, savePremierRdvStep } from "@/server/actions/rdv";
import { formatEuros } from "@/lib/domain/money";

export const metadata: Metadata = { title: "Premier rendez-vous" };

const QUESTIONS = [
  { theme: "Les mariés", title: "Comment s'appellent les mariés ?", fields: ["Prénom 1", "Prénom 2"] },
  { theme: "Les mariés", title: "Comment les contacter ?", fields: ["E-mail", "Téléphone"] },
  { theme: "Les mariés", title: "Comment vous ont-ils connu ?", choices: ["Recommandation", "Réseaux sociaux", "Site internet", "Salon du mariage"] },
  { theme: "Date et lieux", title: "Quand se marient-ils ?", fields: ["Date du mariage"], date: true },
  { theme: "Date et lieux", title: "Où aura lieu la cérémonie ?", fields: ["Commune ou lieu"] },
  { theme: "Date et lieux", title: "Où aura lieu la réception ?", fields: ["Commune ou lieu"] },
  { theme: "Invités", title: "Combien d'invités attendent-ils ?", choices: ["Moins de 50", "50 à 100", "100 à 150", "Plus de 150"] },
  { theme: "Déroulé", title: "Quels moments sont prévus ?", choices: ["Préparatifs", "Cérémonie", "Vin d'honneur", "Dîner"], multiple: true },
  { theme: "Style et envies", title: "Quelle ambiance souhaitent-ils ?", choices: ["Naturelle et spontanée", "Élégante", "Intimiste", "Festive"] },
  { theme: "Budget", title: "Quel budget prévoient-ils pour les photos ?", choices: ["Moins de 1 500 €", "1 500 à 2 500 €", "2 500 à 3 500 €", "Plus de 3 500 €"] },
  { theme: "Autres prestataires", title: "Quels prestataires ont-ils déjà choisis ?", choices: ["Vidéaste", "Wedding planner", "Traiteur", "Aucun pour le moment"], multiple: true },
  { theme: "Photographie", title: "Quelle durée de prise de vue souhaitez-vous ?", choices: ["4 heures", "8 heures", "10 heures", "12 heures ou plus"] },
  { theme: "Photographie", title: "Faut-il photographier les préparatifs ?", choices: ["Oui, les deux mariés", "Un seul des mariés", "Non"] },
  { theme: "Photographie", title: "Souhaitez-vous une séance couple avant le mariage ?", choices: ["Oui", "Non"] },
  { theme: "Photographie", title: "Quelle cérémonie est prévue ?", choices: ["Cérémonie laïque", "Cérémonie religieuse", "Les deux", "Mairie uniquement"] },
  { theme: "Photographie", title: "Le lieu impose-t-il des contraintes pour les photos ?", choices: ["Pas de flash", "Déplacements limités", "Aucune contrainte"] },
  { theme: "Photographie", title: "Souhaitez-vous un album photo ?", choices: ["Oui, un album", "Plusieurs albums", "Des tirages seulement", "Non"] },
  { theme: "Photographie", title: "Souhaitez-vous un second photographe ?", choices: ["Oui, toute la journée", "Oui, quelques heures", "Non"] },
  { theme: "Photographie", title: "Quel style de photos aimez-vous ?", choices: ["Reportage spontané", "Portraits posés", "Noir et blanc", "Couleurs douces"], multiple: true },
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

export default async function FirstMeetingPage({ searchParams }: { searchParams: Promise<{ q?: string; erreur?: string }> }) {
  const session = await requireSession();
  if (session.profile.role !== "vendor") redirect("/espace");
  const query = await searchParams;
  const resume = query.q === "resume";
  const index = resume ? QUESTIONS.length - 1 : Math.min(QUESTIONS.length - 1, Math.max(0, Number(query.q ?? "1") - 1));
  const question = QUESTIONS[index]!;
  const next = Math.min(QUESTIONS.length, index + 2);
  const themeIndex = THEMES.indexOf(question.theme);
  const saved = session.vendor ? await loadRdvAnswer(session.vendor.id, index + 1) : { fallback: "", note: "", answer: "" };
  const catalog = session.vendor ? await loadVendorCatalog(session.vendor.id) : { formulas: [], options: [] };
  const vendorOptions = catalog.options.filter((option) => !option.id.startsWith("default-"));
  const allAnswers = resume && session.vendor ? await loadAllRdvAnswers(session.vendor.id) : {};
  const fieldValues = saved.answer.split("·").map((part) => part.trim());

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
        <section className={`flow${question.formula && !resume ? " formula-flow" : ""}`}>
          <div className="progress">
            <div className="progress-line">
              <span>{resume ? "Résumé" : question.theme}</span>
              <span>
                {resume ? QUESTIONS.length : index + 1} / {QUESTIONS.length}
              </span>
            </div>
            <nav className="theme-progress" aria-label="Progression par thème">
              {THEMES.map((theme, themePos) => {
                const first = QUESTIONS.findIndex((item) => item.theme === theme) + 1;
                const current = !resume && theme === question.theme;
                const done = themePos < themeIndex || resume ? 100 : current ? 40 : 0;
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
          {resume ? (
            <>
              <h1>Résumé du rendez-vous</h1>
              {query.erreur ? <p>Le dossier n&apos;a pas pu être créé. Vérifiez les prénoms et réessayez.</p> : null}
              <ul className="fields">
                {QUESTIONS.map((item, itemIndex) => {
                  const row = allAnswers[String(itemIndex + 1)];
                  const value = row?.answer || row?.fallback || "Non renseigné";
                  return (
                    <li key={item.title} className="field">
                      <Link href={`/premier-rdv?q=${itemIndex + 1}`}>{item.title}</Link>
                      <span>{value}</span>
                    </li>
                  );
                })}
              </ul>
              <div className="nav">
                <Link className="link" href={`/premier-rdv?q=${QUESTIONS.length}`}>
                  Précédent
                </Link>
                <form action={finishPremierRdv}>
                  <button className="btn" type="submit">
                    Terminer
                  </button>
                </form>
              </div>
            </>
          ) : (
            <>
              <h1>{question.title}</h1>
              {question.formula ? (
                <>
                  {catalog.formulas.length === 0 ? (
                    <p>
                      Aucune formule n&apos;est encore définie.{" "}
                      <Link href="/reglages?v=formules">Ajoutez vos formules</Link> pour les proposer ici.
                    </p>
                  ) : (
                    <div className="formula-choices">
                      {catalog.formulas.map((plan) => (
                        <form key={plan.id} action={savePremierRdvStep}>
                          <input type="hidden" name="question" value={String(index + 1)} />
                          <input type="hidden" name="next" value="resume" />
                          <input type="hidden" name="choice" value={`${plan.title}${plan.priceCents != null ? ` · ${formatEuros(plan.priceCents)}` : ""}`} />
                          <button className={`choice formula-choice${saved.answer.startsWith(plan.title) ? " selected" : ""}`} type="submit">
                            <span>{plan.title}</span>
                            <span className="fp">{plan.priceCents != null ? formatEuros(plan.priceCents) : "Sur devis"}</span>
                            <span className="specs">
                              <small>{plan.description}</small>
                            </span>
                          </button>
                        </form>
                      ))}
                    </div>
                  )}
                  <div className="formula-lower">
                    <div>
                      <div className="opt-title">Options</div>
                      {vendorOptions.length === 0 ? <p>Aucune option enregistrée.</p> : null}
                      {vendorOptions.map((option) => (
                        <div className="opt" key={option.id}>
                          <span className="oname">{option.title}</span>
                          <span className="oprice">{option.priceCents != null ? `+ ${formatEuros(option.priceCents)}` : ""}</span>
                        </div>
                      ))}
                    </div>
                    <div className="total-box">
                      <div className="opt-title">Formule retenue</div>
                      <div className="amount">{saved.answer || "À choisir"}</div>
                      <div className="tax" hidden>
                        TVA
                      </div>
                    </div>
                  </div>
                </>
              ) : question.fields ? (
                <form id="rdv-fields" action={savePremierRdvStep} className="fields">
                  <input type="hidden" name="question" value={String(index + 1)} />
                  <input type="hidden" name="next" value={String(next)} />
                  {question.fields.map((field, fieldIndex) => (
                    <label key={field} className="field">
                      {field}
                      {"date" in question && question.date ? (
                        <input
                          name="field"
                          type="date"
                          defaultValue={/^\d{4}-\d{2}-\d{2}$/.test(fieldValues[fieldIndex] ?? "") ? fieldValues[fieldIndex] : ""}
                          style={{ colorScheme: "light", background: "#f5f1e8", color: "#1f2a22", borderColor: "#6b7f62" }}
                        />
                      ) : (
                        <input name="field" defaultValue={fieldValues[fieldIndex] ?? ""} />
                      )}
                    </label>
                  ))}
                  {"date" in question && question.date ? <p className="fine">Laissez vide si la date n&apos;est pas encore fixée.</p> : null}
                </form>
              ) : "multiple" in question && question.multiple ? (
                  <form id="rdv-fields" action={savePremierRdvStep} className="choices">
                    <input type="hidden" name="question" value={String(index + 1)} />
                    <input type="hidden" name="next" value={String(next)} />
                    {(question.choices ?? []).map((choice) => (
                      <label key={choice} className={`choice${saved.answer.split(" · ").includes(choice) ? " selected" : ""}`}>
                        <input type="checkbox" name="choice" value={choice} defaultChecked={saved.answer.split(" · ").includes(choice)} />
                        {choice}
                      </label>
                    ))}
                  </form>
                ) : (
                <div className="choices">
                  {(question.choices ?? []).map((choice) => (
                    <form key={choice} action={savePremierRdvStep}>
                      <input type="hidden" name="question" value={String(index + 1)} />
                      <input type="hidden" name="next" value={String(next)} />
                      <input type="hidden" name="choice" value={choice} />
                      <button className={`choice${saved.answer === choice ? " selected" : ""}`} type="submit">
                        {choice}
                      </button>
                    </form>
                  ))}
                </div>
              )}
              <RdvSaveForm key={`save-${index + 1}`} question={index + 1} />
              <RdvFallbacks key={`fallbacks-${index + 1}`} question={index + 1} initialFallback={saved.fallback} initialNote={saved.note} />
              <RdvNote key={`note-${index + 1}`} question={index + 1} initialNote={saved.note} fallback={saved.fallback} />
              <div className="nav">
                <div style={{ display: "flex", gap: 20, alignItems: "center" }}>
                  {index === 0 ? (
                    <Link className="link" href="/espace/mariages/nouveau">
                      Précédent
                    </Link>
                  ) : question.fields || ("multiple" in question && question.multiple) ? (
                    <button className="link" type="submit" form="rdv-fields" name="direction" value="back">
                      Précédent
                    </button>
                  ) : (
                    <Link className="link" href={`/premier-rdv?q=${index}`}>
                      Précédent
                    </Link>
                  )}
                  <Link className="link" href="/premier-rdv?q=resume">
                    Résumé
                  </Link>
                </div>
                {question.fields || ("multiple" in question && question.multiple) ? (
                  <button className="btn" type="submit" form="rdv-fields">
                    Suivant
                  </button>
                ) : question.formula ? (
                  <Link className="btn" href="/premier-rdv?q=resume">
                    Terminer
                  </Link>
                ) : (
                  <form action={savePremierRdvStep}>
                    <input type="hidden" name="question" value={String(index + 1)} />
                    <input type="hidden" name="next" value={String(next)} />
                    <button className="btn" type="submit">
                      Suivant
                    </button>
                  </form>
                )}
              </div>
            </>
          )}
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
