"use client";

import Link from "next/link";
import { useActionState, useState, useSyncExternalStore } from "react";
import { SIGNUP_METIERS, SIGNUP_STATUTS, defaultUrssafNature, passwordPromptStaysVisible, validateVendorSignupStep, type VendorSignupErrors, type VendorSignupFields } from "@/lib/domain/vendor-signup";
import type { VendorCategory } from "@/lib/domain/categories";
import type { LegalStatus } from "@/lib/domain/activity-profile";
import type { VendorPlan } from "@/lib/domain/plans";
import {
  TESTER_CHARTER_CHECKBOX,
  TESTER_CONSENT_ERROR,
  TESTER_CONSENT_UNDER,
  TESTER_DPA_CHECKBOX,
  TESTER_HOSTING_LINE,
  lookupInviteMessage,
} from "@/lib/domain/beta-testers";
import { signUp, type ActionState } from "@/server/actions/auth";
import "@/styles/maquette-inscription.css";

const PLANS = [
  { id: "essentiel", name: "Essentiel", price: "29 €", founder: "20,30 €", storage: "150 Go", users: "1 utilisateur" },
  { id: "pro", name: "Pro", price: "39 €", founder: "27,30 €", storage: "400 Go", users: "2 utilisateurs" },
  { id: "studio", name: "Studio", price: "69 €", founder: "48,30 €", storage: "1 To", users: "5 utilisateurs" },
] as const;

const STORAGE_KEY = "ringlink-vendor-signup";
const TESTER_STORAGE_KEY = "ringlink-vendor-signup-testeur";
const STEP_COUNT = 6;

type Draft = Omit<VendorSignupFields, "password"> & { step: number; founder: boolean };

const EMPTY: Draft = {
  step: 1,
  category: "",
  firstName: "",
  lastName: "",
  businessName: "",
  email: "",
  legalStatus: "",
  siret: "",
  vatFranchise: "",
  vatNumber: "",
  mediatorName: "",
  mediatorWebsite: "",
  street: "",
  postcode: "",
  city: "",
  plan: "pro",
  founder: true,
  legalAccepted: false,
  termsAccepted: false,
};

export function VendorSignupImmersive({
  nextPath,
  initialEmail = "",
  initialCategory,
  initialPlan,
  initialReferral,
  inviteToken,
  initialFullName,
  testerToken,
  testerLifetime = false,
  testerInviteError,
  foundersOpen = false,
}: {
  nextPath: string;
  initialEmail?: string;
  initialCategory?: VendorCategory;
  initialPlan?: VendorPlan;
  initialReferral?: string;
  inviteToken?: string;
  initialFullName?: string;
  testerToken?: string;
  testerLifetime?: boolean;
  testerInviteError?: string;
  foundersOpen?: boolean;
}) {
  const storageKey = testerToken ? TESTER_STORAGE_KEY : STORAGE_KEY;
  const stored = useSyncExternalStore(
    () => () => {},
    () => sessionStorage.getItem(storageKey),
    () => null,
  );
  const [edited, setEdited] = useState<Draft | null>(null);
  const draft = edited ?? restoreDraft(stored, initialEmail, initialCategory, testerToken ? "studio" : initialPlan, initialFullName);
  const [password, setPassword] = useState("");
  const [askPassword, setAskPassword] = useState(false);
  const [charterAccepted, setCharterAccepted] = useState(false);
  const [dpaAccepted, setDpaAccepted] = useState(false);
  const [errors, setErrors] = useState<VendorSignupErrors>({});
  const [state, action, pending] = useActionState(signUp, {} as ActionState);

  const fields: VendorSignupFields = { ...draft, password, plan: testerToken ? "studio" : draft.plan };
  const step = draft.step;
  const showPasswordAgain = passwordPromptStaysVisible(askPassword || (step === 6 && password.length === 0), password.length);

  function patch(update: Partial<Draft>) {
    const next = { ...draft, ...update, plan: testerToken ? "studio" : (update.plan ?? draft.plan) };
    setEdited(next);
    sessionStorage.setItem(storageKey, JSON.stringify(next));
    setErrors({});
  }

  function go(next: number) {
    patch({ step: next });
  }

  function continueStep() {
    const nextErrors = validateVendorSignupStep(step, fields);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }
    go(Math.min(STEP_COUNT, step + 1));
  }

  const category = draft.category as VendorCategory;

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
          {step} / 7
        </p>
      </header>
      <div className="mi-bar" aria-hidden="true">
        <span style={{ width: `${(step / 7) * 100}%` }} />
      </div>

      <main className="mi-main">
        <form
          action={step === 6 ? action : undefined}
          onSubmit={(event) => {
            if (step < 6) {
              event.preventDefault();
              continueStep();
              return;
            }
            const nextErrors = validateVendorSignupStep(6, fields);
            if (password.length < 8) {
              nextErrors.password = "Saisissez à nouveau votre mot de passe pour terminer l’inscription.";
            }
            if (testerToken && (!charterAccepted || !dpaAccepted)) {
              nextErrors.termsAccepted = TESTER_CONSENT_ERROR;
            }
            if (Object.keys(nextErrors).length > 0) {
              event.preventDefault();
              setErrors(nextErrors);
            } else {
              sessionStorage.removeItem(storageKey);
            }
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" && step < 6 && !(event.target instanceof HTMLTextAreaElement)) {
              event.preventDefault();
              continueStep();
            }
          }}
        >
          <input type="hidden" name="role" value="vendor" />
          <input type="hidden" name="next" value={nextPath || "/espace"} />
          <input type="hidden" name="category" value={draft.category} />
          <input type="hidden" name="first_name" value={draft.firstName} />
          <input type="hidden" name="last_name" value={draft.lastName} />
          <input type="hidden" name="business_name" value={draft.businessName} />
          <input type="hidden" name="email" value={draft.email} />
          <input type="hidden" name="password" value={password} />
          <input type="hidden" name="legal_status" value={draft.legalStatus} />
          <input type="hidden" name="siret" value={draft.siret} />
          <input type="hidden" name="vat_franchise" value={draft.vatFranchise} />
          <input type="hidden" name="vat_number" value={draft.vatFranchise === "non" ? draft.vatNumber : ""} />
          <input type="hidden" name="mediator_name" value={draft.mediatorName} />
          <input type="hidden" name="mediator_website" value={draft.mediatorWebsite} />
          <input type="hidden" name="street" value={draft.street} />
          <input type="hidden" name="postcode" value={draft.postcode} />
          <input type="hidden" name="city" value={draft.city} />
          <input type="hidden" name="plan" value={fields.plan} />
          <input type="hidden" name="urssaf_nature" value={category ? defaultUrssafNature(category) : "liberal"} />
          <input type="hidden" name="has_accountant" value="non" />
          <input type="hidden" name="terms" value={draft.legalAccepted && draft.termsAccepted ? "1" : ""} />
          {inviteToken ? <input type="hidden" name="invite" value={inviteToken} /> : null}
          {testerToken ? <input type="hidden" name="testeur" value={testerToken} /> : null}
          {testerToken && charterAccepted ? <input type="hidden" name="charte" value="1" /> : null}
          {testerToken && dpaAccepted ? <input type="hidden" name="dpa" value="1" /> : null}
          {initialReferral ? <input type="hidden" name="parrain" value={initialReferral} /> : null}
          {testerInviteError ? (
            <p className="mi-error" role="alert">
              {lookupInviteMessage(testerInviteError)}
            </p>
          ) : null}

          {step === 1 ? (
            <section>
              <p className="mi-kicker">Inscription prestataire</p>
              <h1>Quel est votre métier ?</h1>
              <div className="mi-choices">
                {SIGNUP_METIERS.map((item) => (
                  <button key={item.id} type="button" className={item.id === draft.category ? "is-on" : ""} onClick={() => patch({ category: item.id })}>
                    {item.label}
                  </button>
                ))}
              </div>
              <FieldError message={errors.category} />
            </section>
          ) : null}

          {step === 2 ? (
            <section>
              <p className="mi-kicker">Votre identité</p>
              <h1>Comment vous présenter ?</h1>
              <Field label="Prénom" value={draft.firstName} error={errors.firstName} autoComplete="given-name" onChange={(firstName) => patch({ firstName })} />
              <Field label="Nom" value={draft.lastName} error={errors.lastName} autoComplete="family-name" onChange={(lastName) => patch({ lastName })} />
              <Field label="Nom commercial" value={draft.businessName} error={errors.businessName} autoComplete="organization" onChange={(businessName) => patch({ businessName })} />
            </section>
          ) : null}

          {step === 3 ? (
            <section>
              <p className="mi-kicker">Votre compte</p>
              <h1>Où vous écrire ?</h1>
              <Field label="E-mail" type="email" value={draft.email} error={errors.email} autoComplete="email" onChange={(email) => patch({ email })} />
              <Field label="Mot de passe" type="password" value={password} error={errors.password} autoComplete="new-password" onChange={setPassword} />
              <p className="mi-help">8 caractères minimum.</p>
            </section>
          ) : null}

          {step === 4 ? (
            <section>
              <p className="mi-kicker">Votre entreprise</p>
              <h1>Quel est votre statut ?</h1>
              <div className="mi-choices mi-choices-compact">
                {SIGNUP_STATUTS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={item.id === draft.legalStatus ? "is-on" : ""}
                    onClick={() => patch({ legalStatus: item.id as LegalStatus })}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <FieldError message={errors.legalStatus} />
              <Field label="Adresse professionnelle" value={draft.street} error={errors.street} autoComplete="street-address" onChange={(street) => patch({ street })} />
              <Field label="Code postal" value={draft.postcode} error={errors.postcode} inputMode="numeric" autoComplete="postal-code" onChange={(postcode) => patch({ postcode })} />
              <Field label="Ville" value={draft.city} error={errors.city} autoComplete="address-level2" onChange={(city) => patch({ city })} />
              <Field label="SIRET" value={draft.siret} error={errors.siret} inputMode="numeric" onChange={(siret) => patch({ siret })} />
              <p className="mi-help">14 chiffres. Le numéro est contrôlé par la clé de Luhn.</p>
              <p className="mi-question">Bénéficiez-vous de la franchise en base de TVA ?</p>
              <div className="mi-choices mi-choices-row">
                <button type="button" className={draft.vatFranchise === "oui" ? "is-on" : ""} onClick={() => patch({ vatFranchise: "oui" })}>
                  Oui
                </button>
                <button type="button" className={draft.vatFranchise === "non" ? "is-on" : ""} onClick={() => patch({ vatFranchise: "non" })}>
                  Non
                </button>
              </div>
              <FieldError message={errors.vatFranchise} />
              <p className="mi-help">Si oui, vos devis et factures porteront « TVA non applicable, art. L.233-3 du CIBS ».</p>
              {draft.vatFranchise === "non" ? (
                <Field label="Numéro de TVA intracommunautaire" value={draft.vatNumber} error={errors.vatNumber} onChange={(vatNumber) => patch({ vatNumber })} />
              ) : null}
              <Field label="Médiateur de la consommation" value={draft.mediatorName} error={errors.mediatorName} onChange={(mediatorName) => patch({ mediatorName })} />
              <Field label="Site du médiateur" value={draft.mediatorWebsite} error={errors.mediatorWebsite} onChange={(mediatorWebsite) => patch({ mediatorWebsite })} />
              <p className="mi-help">
                Obligatoire dès que vous vendez à des particuliers. Indiquez le médiateur avec lequel vous avez signé une convention, ainsi que son site.
              </p>
            </section>
          ) : null}

          {step === 5 && testerToken ? (
            <section>
              <p className="mi-kicker">Votre accès</p>
              <h1>{testerLifetime ? "Studio offert à vie" : "Studio gratuit pendant 90 jours"}</h1>
              <p className="mi-lead">
                {testerLifetime
                  ? "Votre accès Studio est offert, sans paiement ni date de fin. Aucune carte bancaire."
                  : "La formule Studio est gratuite pendant 90 jours, sans paiement ni carte bancaire."}
              </p>
              <p className="mi-help">{TESTER_HOSTING_LINE}</p>
            </section>
          ) : null}

          {step === 5 && !testerToken ? (
            <section>
              <p className="mi-kicker">Votre formule</p>
              <h1>Choisissez votre offre</h1>
              <p className="mi-lead">Essai Pro d&apos;un mois, sans carte bancaire. Les prix sont mensuels ; l&apos;annuel offre deux mois.</p>
              <div className="mi-plans">
                {PLANS.map((item) => (
                  <button key={item.id} type="button" className={item.id === draft.plan ? "is-on" : ""} onClick={() => patch({ plan: item.id })}>
                    <span className="mi-plan-name">{item.name}</span>
                    <span className="mi-plan-price">
                      {item.price} <small>par mois</small>
                    </span>
                    {foundersOpen ? <span className="mi-plan-founder">Fondateurs : {item.founder} par mois</span> : null}
                    <span className="mi-plan-limits">
                      Mariages illimités · {item.storage} de stockage galerie · {item.users}
                    </span>
                  </button>
                ))}
              </div>
              <FieldError message={errors.plan} />
              {foundersOpen ? (
                <>
                  <label className="mi-check">
                    <input type="checkbox" checked={draft.founder} onChange={(event) => patch({ founder: event.target.checked })} />
                    <span>Offre fondateurs : −30 % à vie pour les 20 testeurs du programme.</span>
                  </label>
                  <p className="mi-help">L’essai ne réserve pas une place fondateur. La remise s’applique au premier paiement, tant que l’abonnement reste actif.</p>
                </>
              ) : null}
            </section>
          ) : null}

          {step === 6 ? (
            <section>
              <p className="mi-kicker">Avant de commencer</p>
              <h1>Mentions et conditions</h1>
              <div className="mi-legal">
                <p>
                  {draft.businessName} · {SIGNUP_STATUTS.find((item) => item.id === draft.legalStatus)?.label} · SIRET {draft.siret}
                </p>
                <p>{draft.vatFranchise === "oui" ? "TVA non applicable, art. L.233-3 du CIBS" : "TVA applicable selon votre régime"}</p>
                <p>
                  Médiateur : {draft.mediatorName} · {draft.mediatorWebsite}
                </p>
                <p>
                  {draft.street}, {draft.postcode} {draft.city}
                </p>
              </div>
              {showPasswordAgain ? (
                <>
                  <p className="mi-help">Votre session a été rechargée. Le mot de passe n’est pas conservé.</p>
                  <Field
                    label="Mot de passe"
                    type="password"
                    value={password}
                    error={errors.password}
                    autoComplete="new-password"
                    onChange={(value) => {
                      setAskPassword(true);
                      setPassword(value);
                    }}
                  />
                </>
              ) : null}
              <label className="mi-check">
                <input type="checkbox" checked={draft.legalAccepted} onChange={(event) => patch({ legalAccepted: event.target.checked })} />
                <span>Je confirme ces mentions légales. Elles figureront sur mes devis et factures.</span>
              </label>
              <FieldError message={errors.legalAccepted} />
              {testerToken ? (
                <>
                  <label className="mi-check">
                    <input type="checkbox" checked={charterAccepted} onChange={(event) => setCharterAccepted(event.target.checked)} />
                    <span>
                      {TESTER_CHARTER_CHECKBOX}{" "}
                      <Link href="/charte-testeurs">charte du programme testeurs</Link>
                    </span>
                  </label>
                  <label className="mi-check">
                    <input type="checkbox" checked={dpaAccepted} onChange={(event) => setDpaAccepted(event.target.checked)} />
                    <span>
                      {TESTER_DPA_CHECKBOX}{" "}
                      <Link href="/sous-traitance">contrat de sous-traitance</Link>
                    </span>
                  </label>
                </>
              ) : null}
              <label className="mi-check">
                <input type="checkbox" checked={draft.termsAccepted} onChange={(event) => patch({ termsAccepted: event.target.checked })} />
                <span>
                  J’accepte les <Link href="/cgv">CGV</Link> et les <Link href="/cgu">CGU</Link>.
                </span>
              </label>
              <FieldError message={errors.termsAccepted} />
              {testerToken ? (
                <div className="mi-trial">
                  <p>{TESTER_CONSENT_UNDER}</p>
                  <p>{TESTER_HOSTING_LINE}</p>
                </div>
              ) : (
                <div className="mi-trial">
                  <p>Essai Pro d&apos;un mois, sans carte bancaire. Rien n’est prélevé sans votre accord.</p>
                  <p>
                    À la fin de l’essai, sans abonnement, le compte passe en lecture seule pendant 30 jours. Vous pouvez alors vous abonner ou exporter vos
                    données. Ensuite, le compte peut être supprimé.
                  </p>
                </div>
              )}
            </section>
          ) : null}

          {state.error ? (
            <p className="mi-error" role="alert">
              {state.error}
            </p>
          ) : null}

          {step < 6 ? (
            <button className="mi-next" type="button" onClick={continueStep}>
              Continuer
            </button>
          ) : (
            <button className="mi-next" type="submit" disabled={pending}>
              {pending ? "Création…" : testerToken ? "Activer mon accès" : "Continuer"}
            </button>
          )}
        </form>
      </main>
    </div>
  );
}

function restoreDraft(
  raw: string | null,
  initialEmail: string,
  initialCategory: VendorCategory | undefined,
  initialPlan: VendorPlan | undefined,
  initialFullName?: string,
): Draft {
  const parts = (initialFullName ?? "").trim().split(/\s+/).filter(Boolean);
  const base: Draft = {
    ...EMPTY,
    email: initialEmail,
    category: initialCategory ?? "",
    plan: initialPlan ?? "pro",
    firstName: parts.length > 1 ? parts.slice(0, -1).join(" ") : parts[0] ?? "",
    lastName: parts.length > 1 ? parts[parts.length - 1] ?? "" : "",
  };
  if (!raw) return base;
  try {
    const saved = JSON.parse(raw) as Partial<Draft>;
    return {
      ...base,
      ...saved,
      email: saved.email || base.email,
      category: saved.category || base.category,
      firstName: saved.firstName || base.firstName,
      lastName: saved.lastName || base.lastName,
      plan: saved.plan || base.plan,
      step: saved.step && saved.step >= 1 && saved.step <= STEP_COUNT ? saved.step : 1,
    };
  } catch {
    return base;
  }
}

function Field({
  label,
  value,
  error,
  onChange,
  type = "text",
  autoComplete,
  inputMode,
}: {
  label: string;
  value: string;
  error?: string;
  onChange: (value: string) => void;
  type?: string;
  autoComplete?: string;
  inputMode?: "numeric";
}) {
  return (
    <label>
      {label}
      <input type={type} value={value} autoComplete={autoComplete} inputMode={inputMode} onChange={(event) => onChange(event.target.value)} />
      <FieldError message={error} />
    </label>
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <span className="mi-error" role="alert">
      {message}
    </span>
  );
}
