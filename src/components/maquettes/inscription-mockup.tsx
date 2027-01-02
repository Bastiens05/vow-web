"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { luhnOk, normalizeCompanyNumber } from "@/lib/domain/siren";

const METIERS = ["Photographe", "Vidéaste", "DJ", "Fleuriste", "Traiteur", "Lieu", "Wedding planner", "Autre"] as const;
const STATUTS = ["EI micro", "EI au réel", "EURL", "SASU", "SARL", "SAS", "Autre"] as const;

const PLANS = [
  { id: "essentiel", name: "Essentiel", price: "29 €", founder: "20,30 €", storage: "150 Go", users: "1 utilisateur" },
  { id: "pro", name: "Pro", price: "39 €", founder: "27,30 €", storage: "400 Go", users: "2 utilisateurs" },
  { id: "studio", name: "Studio", price: "69 €", founder: "48,30 €", storage: "1 To", users: "5 utilisateurs" },
] as const;

const STEP_COUNT = 7;

export function InscriptionMockup({ initialStep }: { initialStep: number }) {
  const [step, setStep] = useState(initialStep);
  const [metier, setMetier] = useState("Photographe");
  const [firstName, setFirstName] = useState("Camille");
  const [lastName, setLastName] = useState("Durand");
  const [business, setBusiness] = useState("Studio Durand");
  const [email, setEmail] = useState("camille@studiodurand.fr");
  const [password, setPassword] = useState("motdepasse");
  const [statut, setStatut] = useState("EI micro");
  const [siret, setSiret] = useState("732 829 320 00074");
  const [tva, setTva] = useState<"oui" | "non" | "">("oui");
  const [mediator, setMediator] = useState("Société Médiation Professionnelle");
  const [mediatorSite, setMediatorSite] = useState("https://www.mediateur-consommation-smp.fr");
  const [plan, setPlan] = useState<(typeof PLANS)[number]["id"]>("pro");
  const [founder, setFounder] = useState(true);
  const [legalOk, setLegalOk] = useState(true);
  const [termsOk, setTermsOk] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const chosen = PLANS.find((item) => item.id === plan) ?? PLANS[1];
  const progress = `${step} / ${STEP_COUNT}`;

  const siretError = useMemo(() => {
    const digits = normalizeCompanyNumber(siret);
    if (!digits) return "Le SIRET est obligatoire.";
    if (!/^\d{14}$/.test(digits) || !luhnOk(digits)) return "Le SIRET doit contenir 14 chiffres valides.";
    return null;
  }, [siret]);

  function go(next: number) {
    setError(null);
    setStep(next);
  }

  function continueStep() {
    if (step === 2 && (!firstName.trim() || !lastName.trim() || !business.trim())) {
      setError("Indiquez votre prénom, votre nom et le nom commercial.");
      return;
    }
    if (step === 3 && (!email.includes("@") || password.length < 8)) {
      setError("Indiquez un e-mail valide et un mot de passe d’au moins 8 caractères.");
      return;
    }
    if (step === 4) {
      if (siretError) {
        setError(siretError);
        return;
      }
      if (!tva) {
        setError("Indiquez si vous bénéficiez de la franchise en base de TVA.");
        return;
      }
      if (!mediator.trim() || !mediatorSite.trim()) {
        setError("Le médiateur de la consommation est obligatoire.");
        return;
      }
    }
    if (step === 6 && (!legalOk || !termsOk)) {
      setError("Acceptez les mentions légales, les CGV et les CGU pour continuer.");
      return;
    }
    go(Math.min(STEP_COUNT, step + 1));
  }

  return (
    <div className="mi">
      <header className="mi-top">
        {step > 1 ? (
          <button className="mi-back" type="button" onClick={() => go(step - 1)} aria-label="Étape précédente">
            ←
          </button>
        ) : (
          <span className="mi-back is-hidden" aria-hidden="true">
            ←
          </span>
        )}
        <p className="mi-brand">RINGLINK</p>
        <p className="mi-progress" aria-live="polite">
          {progress}
        </p>
      </header>
      <div className="mi-bar" aria-hidden="true">
        <span style={{ width: `${(step / STEP_COUNT) * 100}%` }} />
      </div>

      <main className="mi-main">
        {step === 1 ? (
          <section>
            <p className="mi-kicker">Inscription prestataire</p>
            <h1>Quel est votre métier ?</h1>
            <div className="mi-choices">
              {METIERS.map((item) => (
                <button key={item} type="button" className={item === metier ? "is-on" : ""} onClick={() => setMetier(item)}>
                  {item}
                </button>
              ))}
            </div>
          </section>
        ) : null}

        {step === 2 ? (
          <section>
            <p className="mi-kicker">Votre identité</p>
            <h1>Comment vous présenter ?</h1>
            <label>
              Prénom
              <input value={firstName} onChange={(event) => setFirstName(event.target.value)} autoComplete="given-name" />
            </label>
            <label>
              Nom
              <input value={lastName} onChange={(event) => setLastName(event.target.value)} autoComplete="family-name" />
            </label>
            <label>
              Nom commercial
              <input value={business} onChange={(event) => setBusiness(event.target.value)} autoComplete="organization" />
            </label>
          </section>
        ) : null}

        {step === 3 ? (
          <section>
            <p className="mi-kicker">Votre compte</p>
            <h1>Où vous écrire ?</h1>
            <label>
              E-mail
              <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" />
            </label>
            <label>
              Mot de passe
              <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" />
            </label>
            <p className="mi-help">8 caractères minimum. Cette maquette n’enregistre aucun compte.</p>
          </section>
        ) : null}

        {step === 4 ? (
          <section>
            <p className="mi-kicker">Votre entreprise</p>
            <h1>Quel est votre statut ?</h1>
            <div className="mi-choices mi-choices-compact">
              {STATUTS.map((item) => (
                <button key={item} type="button" className={item === statut ? "is-on" : ""} onClick={() => setStatut(item)}>
                  {item}
                </button>
              ))}
            </div>
            <label>
              SIRET
              <input value={siret} onChange={(event) => setSiret(event.target.value)} inputMode="numeric" />
            </label>
            <p className="mi-help">14 chiffres. Le numéro est contrôlé par la clé de Luhn.</p>
            <p className="mi-question">Bénéficiez-vous de la franchise en base de TVA ?</p>
            <div className="mi-choices mi-choices-row">
              <button type="button" className={tva === "oui" ? "is-on" : ""} onClick={() => setTva("oui")}>
                Oui
              </button>
              <button type="button" className={tva === "non" ? "is-on" : ""} onClick={() => setTva("non")}>
                Non
              </button>
            </div>
            <p className="mi-help">Si oui, vos devis et factures porteront « TVA non applicable, art. L.233-3 du CIBS ».</p>
            <label>
              Médiateur de la consommation
              <input value={mediator} onChange={(event) => setMediator(event.target.value)} />
            </label>
            <label>
              Site du médiateur
              <input value={mediatorSite} onChange={(event) => setMediatorSite(event.target.value)} />
            </label>
            <p className="mi-help">
              Obligatoire dès que vous vendez à des particuliers. Indiquez le médiateur avec lequel vous avez signé une convention, ainsi que son site.
            </p>
          </section>
        ) : null}

        {step === 5 ? (
          <section>
            <p className="mi-kicker">Votre formule</p>
            <h1>Choisissez votre offre</h1>
            <p className="mi-lead">Essai Pro d&apos;un mois, sans carte bancaire. Les prix sont mensuels ; l&apos;annuel offre deux mois.</p>
            <div className="mi-plans">
              {PLANS.map((item) => (
                <button key={item.id} type="button" className={item.id === plan ? "is-on" : ""} onClick={() => setPlan(item.id)}>
                  <span className="mi-plan-name">{item.name}</span>
                  <span className="mi-plan-price">
                    {item.price} <small>par mois</small>
                  </span>
                  <span className="mi-plan-founder">Fondateurs : {item.founder} par mois</span>
                  <span className="mi-plan-limits">
                    Mariages illimités · {item.storage} de stockage galerie · {item.users}
                  </span>
                </button>
              ))}
            </div>
            <label className="mi-check">
              <input type="checkbox" checked={founder} onChange={(event) => setFounder(event.target.checked)} />
              <span>Offre fondateurs : −30 % à vie pour les 20 premiers prestataires qui souscrivent.</span>
            </label>
            <p className="mi-help">L’essai ne réserve pas une place fondateur. La remise s’applique au premier paiement, tant que l’abonnement reste actif.</p>
          </section>
        ) : null}

        {step === 6 ? (
          <section>
            <p className="mi-kicker">Avant de commencer</p>
            <h1>Mentions et conditions</h1>
            <div className="mi-legal">
              <p>
                {business} · {statut} · SIRET {siret}
              </p>
              <p>{tva === "oui" ? "TVA non applicable, art. L.233-3 du CIBS" : "TVA applicable selon votre régime"}</p>
              <p>
                Médiateur : {mediator} · {mediatorSite}
              </p>
            </div>
            <label className="mi-check">
              <input type="checkbox" checked={legalOk} onChange={(event) => setLegalOk(event.target.checked)} />
              <span>Je confirme ces mentions légales. Elles figureront sur mes devis et factures.</span>
            </label>
            <label className="mi-check">
              <input type="checkbox" checked={termsOk} onChange={(event) => setTermsOk(event.target.checked)} />
              <span>
                J’accepte les <Link href="/cgv">CGV</Link> et les <Link href="/cgu">CGU</Link>.
              </span>
            </label>
            <div className="mi-trial">
              <p>Essai Pro d&apos;un mois, sans carte bancaire. Rien n’est prélevé sans votre accord.</p>
              <p>
                À la fin de l’essai, sans abonnement, le compte passe en lecture seule pendant 30 jours. Vous pouvez alors vous abonner ou exporter vos
                données. Ensuite, le compte peut être supprimé.
              </p>
            </div>
          </section>
        ) : null}

        {step === 7 ? (
          <section className="mi-welcome">
            <p className="mi-kicker">C’est prêt</p>
            <h1>Bienvenue, {firstName}</h1>
            <p className="mi-lead">
              {business} · {metier}
            </p>
            <p>
              Votre essai Pro dure un mois, sans carte. La formule retenue pour la suite est {chosen.name}, à{" "}
              {founder ? `${chosen.founder} par mois avec l’offre fondateurs` : `${chosen.price} par mois`}.
            </p>
            <p className="mi-help">Maquette uniquement. Aucun compte n’a été créé.</p>
          </section>
        ) : null}

        {error ? (
          <p className="mi-error" role="alert">
            {error}
          </p>
        ) : null}

        {step < 7 ? (
          <button className="mi-next" type="button" onClick={continueStep}>
            Continuer
          </button>
        ) : (
          <Link className="mi-next" href="/maquettes/inscription?etape=1">
            Revoir la maquette
          </Link>
        )}
      </main>
    </div>
  );
}
