"use client";

import { useActionState, useState, type ChangeEvent, type ReactNode } from "react";
import Link from "next/link";
import { RinglinkAuthShell } from "@/components/auth/ringlink-auth-shell";
import { LoginForm } from "@/components/auth/auth-forms";
import { AddressInput } from "@/components/ui/address-input";
import { URSSAF_RATES_2026 } from "@/lib/domain/urssaf";
import { Alert } from "@/components/ui/alert";
import type { LegalStatus } from "@/lib/domain/activity-profile";
import { isValidEmail } from "@/lib/domain/auth-routing";
import type { UrssafNature } from "@/lib/domain/urssaf";
import { PLAN_OFFERS, isVendorPlan, planLabel, type VendorPlan } from "@/lib/domain/plans";
import { formatPriceEuros } from "@/lib/domain/founders";
import { SIGNUP_VENDOR_CATEGORIES, categoryLabel, type VendorCategory } from "@/lib/domain/categories";
import { WEDDING_VOLUMES, type WeddingVolume } from "@/lib/domain/volume";
import { signUp, type ActionState } from "@/server/actions/auth";
import { VendorSignupImmersive } from "@/components/auth/vendor-signup-immersive";
import {
  TESTER_CHARTER_CHECKBOX,
  TESTER_CONSENT_ERROR,
  TESTER_CONSENT_UNDER,
  TESTER_DPA_CHECKBOX,
  TESTER_HOSTING_LINE,
  lookupInviteMessage,
} from "@/lib/domain/beta-testers";

type Step = "choose" | "vendor" | "couple" | "invite";

export function AuthFlow({
  mode,
  nextPath,
  initialEmail = "",
  lockedRole,
  inviteToken,
  testerToken,
  testerLifetime = false,
  testerInviteError,
  initialCategory,
  initialFullName,
  initialPlan,
  initialReferral,
  notice,
}: {
  mode: "login" | "signup";
  nextPath: string;
  initialEmail?: string;
  lockedRole?: "vendor" | "couple";
  inviteToken?: string;
  testerToken?: string;
  testerLifetime?: boolean;
  testerInviteError?: string;
  initialCategory?: VendorCategory;
  initialFullName?: string;
  initialPlan?: VendorPlan;
  initialReferral?: string;
  notice?: ReactNode;
}) {
  const invite = nextPath.startsWith("/invitation/") || nextPath.startsWith("/equipe/");
  const [step, setStep] = useState<Step>(
    mode === "login"
      ? "invite"
      : invite
        ? "invite"
        : lockedRole === "vendor"
          ? "vendor"
          : lockedRole === "couple"
            ? "couple"
            : "choose",
  );
  const [email, setEmail] = useState(initialEmail);
  const [category, setCategory] = useState<VendorCategory | null>(initialCategory ?? null);
  const [businessName, setBusinessName] = useState("");
  const [city, setCity] = useState("");
  const [phone, setPhone] = useState("");
  const [instagram, setInstagram] = useState("");
  const [website, setWebsite] = useState("");
  const [partnerOne, setPartnerOne] = useState("");
  const [partnerOneLast, setPartnerOneLast] = useState("");
  const [partnerTwo, setPartnerTwo] = useState("");
  const [partnerTwoLast, setPartnerTwoLast] = useState("");
  const [weddingDate, setWeddingDate] = useState("");
  const [weddingsPerYear, setWeddingsPerYear] = useState<WeddingVolume | "">("");
  const [legalStatus, setLegalStatus] = useState<LegalStatus | "">("");
  const [urssafNature, setUrssafNature] = useState<UrssafNature | "">("");
  const [vatFranchise, setVatFranchise] = useState<"oui" | "non" | "">("");
  const [hasAccountant, setHasAccountant] = useState<"oui" | "non" | "">("");
  const initialParts = (initialFullName ?? "").trim().split(/\s+/).filter(Boolean);
  const [firstName, setFirstName] = useState(initialParts.length > 1 ? initialParts.slice(0, -1).join(" ") : initialParts[0] ?? "");
  const [lastName, setLastName] = useState(initialParts.length > 1 ? initialParts[initialParts.length - 1] ?? "" : "");
  const fullName = [firstName.trim(), lastName.trim()].filter(Boolean).join(" ");
  const [vendorStep, setVendorStep] = useState(0);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [charterAccepted, setCharterAccepted] = useState(false);
  const [dpaAccepted, setDpaAccepted] = useState(false);
  const [termsError, setTermsError] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [shown, setShown] = useState(false);
  const [state, action, pending] = useActionState(signUp, {} as ActionState);

  const title =
    mode === "login"
      ? "Bon retour"
      : step === "choose"
        ? "Bienvenue"
        : step === "vendor"
          ? vendorQuestionTitle(vendorStep)
          : step === "couple"
            ? "Votre mariage"
            : "Créer le compte";

  const intro =
    mode === "login"
      ? "Votre e-mail et le mot de passe choisi à l'inscription."
      : step === "choose"
        ? "Dites-nous qui vous êtes. Les mariés arrivent en général par l'invitation."
        : step === "vendor"
          ? "Une question à la fois. Le mot de passe ouvre l'espace tout de suite."
          : step === "couple"
            ? "Les prénoms, les noms et la date. Le mot de passe ouvre l'espace tout de suite."
            : "Un e-mail et un mot de passe. L'espace s'ouvre sans message à confirmer.";

  if (mode === "signup" && step === "vendor") {
    return (
      <VendorSignupImmersive
        nextPath={nextPath}
        initialEmail={email}
        initialCategory={category ?? undefined}
        initialPlan={testerToken ? "studio" : initialPlan}
        initialReferral={initialReferral}
        inviteToken={inviteToken}
        initialFullName={initialFullName}
        testerToken={testerToken}
        testerLifetime={testerLifetime}
        testerInviteError={testerInviteError}
      />
    );
  }

  return (
    <RinglinkAuthShell>
          {notice ? <div className="rl-login-notice">{notice}</div> : null}
          {testerInviteError ? <Alert>{lookupInviteMessage(testerInviteError)}</Alert> : null}
          <h1>{title}</h1>
          <p className="rl-login-intro">{intro}</p>

          {mode === "login" ? (
            <div className="mt-8">
              <LoginForm nextPath={nextPath || "/espace"} initialEmail={initialEmail} />
              <p className="mt-6 text-center text-sm text-muted">
                Pas encore de compte ?{" "}
                <Link href={`/inscription?next=${encodeURIComponent(nextPath || "/espace")}`} className="underline">
                  Créer un compte
                </Link>
              </p>
            </div>
          ) : null}

          {mode === "signup" && step === "choose" ? (
            <div className="mt-8 grid gap-3">
              <button type="button" className="auth-choice" onClick={() => pick("vendor")}>
                Je suis prestataire
              </button>
              <button type="button" className="auth-choice" onClick={() => pick("couple")}>
                Nous sommes les mariés
              </button>
              <p className="pt-4 text-center text-sm text-muted">
                Déjà un compte ?{" "}
                <Link href="/connexion" className="underline">
                  Se connecter
                </Link>
              </p>
            </div>
          ) : null}

          {mode === "signup" && step === "vendor" ? (
            <form
              action={action}
              className="mt-8 grid gap-4"
              onSubmit={(event) => {
                if (testerToken && (!charterAccepted || !dpaAccepted || !termsAccepted)) {
                  event.preventDefault();
                  setTermsError(TESTER_CONSENT_ERROR);
                  return;
                }
                if (!termsAccepted) {
                  event.preventDefault();
                  setTermsError("Acceptez les CGV et le contrat de sous-traitance des données.");
                }
              }}
            >
              <input type="hidden" name="next" value={nextPath || "/espace"} />
              {inviteToken ? <input type="hidden" name="invite" value={inviteToken} /> : null}
              {testerToken ? <input type="hidden" name="testeur" value={testerToken} /> : null}
              <input type="hidden" name="plan" value={initialPlan && isVendorPlan(initialPlan) ? initialPlan : ""} />
              {initialReferral ? <input type="hidden" name="parrain" value={initialReferral} /> : null}
              <RoleChoice selected="vendor" />
              {initialPlan && isVendorPlan(initialPlan) ? <ChosenPlan plan={initialPlan} /> : null}
              <input type="hidden" name="category" value={category ?? ""} />
              <input type="hidden" name="legal_status" value={legalStatus} />
              <input type="hidden" name="urssaf_nature" value={urssafNature} />
              <input type="hidden" name="vat_franchise" value={vatFranchise} />
              <input type="hidden" name="has_accountant" value={hasAccountant} />
              <input type="hidden" name="business_name" value={businessName} />
              <input type="hidden" name="city" value={city} />
              <input type="hidden" name="weddings_per_year" value={weddingsPerYear} />
              <input type="hidden" name="phone" value={phone} />
              <input type="hidden" name="instagram" value={instagram} />
              <input type="hidden" name="website" value={website} />
              <input type="hidden" name="full_name" value={fullName} />
              <input type="hidden" name="first_name" value={firstName} />
              <input type="hidden" name="last_name" value={lastName} />
              <input type="hidden" name="email" value={email} />
              <input type="hidden" name="password" value={password} />
              {vendorStep === 0 ? (
                <div className="flex flex-wrap gap-2">
                  {SIGNUP_VENDOR_CATEGORIES.map((value) => (
                    <button
                      key={value}
                      type="button"
                      className={value === category ? "auth-chip auth-chip-on" : "auth-chip"}
                      onClick={() => setCategory(value)}
                    >
                      {categoryLabel(value)}
                    </button>
                  ))}
                </div>
              ) : null}
              {vendorStep === 1 ? (
                <div className="grid gap-4">
                  <FieldLike label="Prénom" name="first_name_visible" value={firstName} onChange={setFirstName} autoComplete="given-name" />
                  <FieldLike label="Nom" name="last_name_visible" value={lastName} onChange={setLastName} autoComplete="family-name" />
                </div>
              ) : null}
              {vendorStep === 2 ? (
                <ChoiceRow
                  options={[
                    ["auto_entreprise", "EI micro-entrepreneur"],
                    ["ei_reel", "EI au réel"],
                    ["eurl", "EURL"],
                    ["sasu", "SASU"],
                    ["sarl", "SARL"],
                    ["sas", "SAS"],
                    ["autre", "Autre"],
                  ]}
                  value={legalStatus}
                  onChange={setLegalStatus}
                />
              ) : null}
              {vendorStep === 3 ? (
                <ChoiceRow
                  options={(Object.keys(URSSAF_RATES_2026) as UrssafNature[]).map((value) => [value, URSSAF_RATES_2026[value].label])}
                  value={urssafNature}
                  onChange={setUrssafNature}
                />
              ) : null}
              {vendorStep === 4 ? (
                <div className="grid gap-3">
                  <p>Bénéficiez-vous de la franchise en base de TVA ? Si oui, vos devis et factures porteront la mention &quot;TVA non applicable, art. L.233-3 du CIBS&quot;.</p>
                  <ChoiceRow
                    options={[
                      ["oui", "Oui"],
                      ["non", "Non"],
                    ]}
                    value={vatFranchise}
                    onChange={setVatFranchise}
                  />
                </div>
              ) : null}
              {vendorStep === 5 ? (
                <ChoiceRow
                  options={[
                    ["oui", "Oui"],
                    ["non", "Non"],
                  ]}
                  value={hasAccountant}
                  onChange={setHasAccountant}
                />
              ) : null}
              {vendorStep === 6 ? (
                <FieldLike label="Nom de l'activité" name="business_name_visible" value={businessName} onChange={setBusinessName} autoComplete="organization" />
              ) : null}
              {vendorStep === 7 ? (
                <label className="grid gap-2 text-sm">
                  Ville
                  <AddressInput
                    name="city_visible"
                    mode="city"
                    value={city}
                    onValueChange={setCity}
                    className="auth-field min-h-14 rounded-2xl px-4 text-lg"
                  />
                </label>
              ) : null}
              {vendorStep === 8 ? (
                <div className="flex flex-wrap gap-2">
                  {WEDDING_VOLUMES.map((value) => (
                    <button
                      key={value}
                      type="button"
                      className={value === weddingsPerYear ? "auth-chip auth-chip-on" : "auth-chip"}
                      onClick={() => setWeddingsPerYear(weddingsPerYear === value ? "" : value)}
                    >
                      {value}
                    </button>
                  ))}
                </div>
              ) : null}
              {vendorStep === 9 ? <FieldLike label="Téléphone" name="phone_visible" value={phone} onChange={setPhone} autoComplete="tel" optional /> : null}
              {vendorStep === 10 ? <FieldLike label="Instagram" name="instagram_visible" value={instagram} onChange={setInstagram} autoComplete="off" optional /> : null}
              {vendorStep === 11 ? <FieldLike label="Site web" name="website_visible" value={website} onChange={setWebsite} autoComplete="url" optional /> : null}
              {vendorStep === 12 ? (
                <FieldLike label="E-mail" name="email_visible" value={email} onChange={setEmail} type="email" autoComplete="email" readOnly={Boolean(initialEmail)} />
              ) : null}
              {vendorStep === 13 ? <SecretField value={password} onChange={setPassword} shown={shown} onToggle={() => setShown((value) => !value)} /> : null}
              {vendorStep === 13 && testerToken ? (
                <div className="grid gap-2 text-sm leading-6">
                  <p className="font-medium">{testerLifetime ? "Studio offert à vie" : "Studio gratuit pendant 90 jours"}</p>
                  <p>
                    {testerLifetime
                      ? "Votre accès Studio est offert, sans paiement ni date de fin. Aucune carte bancaire."
                      : "La formule Studio est gratuite pendant 90 jours, sans paiement ni carte bancaire."}
                  </p>
                  <p>{TESTER_HOSTING_LINE}</p>
                </div>
              ) : null}
              {vendorStep === 13 && !testerToken ? (
                <div className="grid gap-2 text-sm leading-6">
                  <p className="font-medium">Essayez Ringlink Pro pendant 1 mois</p>
                  <p>Profitez d&apos;un mois d&apos;essai gratuit de la formule Pro, sans carte bancaire et sans engagement. Rien ne vous sera prélevé sans votre accord.</p>
                  <ul className="grid gap-1">
                    <li>Essentiel · 29 € par mois ou 290 € par an · Mariages illimités · 150 Go de stockage pour les galeries · 1 utilisateur</li>
                    <li>Pro · 39 € par mois ou 390 € par an · Mariages illimités · 400 Go de stockage pour les galeries · 2 utilisateurs</li>
                    <li>Studio · 69 € par mois ou 690 € par an · Mariages illimités · 1 To de stockage pour les galeries · 5 utilisateurs</li>
                  </ul>
                  <p>TVA non applicable, art. L.233-3 du CIBS. Les prix sont nets de TVA. Abonnement mensuel, sans durée minimale d&apos;engagement.</p>
                  <p>Les couples utilisent Ringlink gratuitement.</p>
                  <p>
                    <strong>-30 % avec l&apos;offre fondateurs.</strong> Les 20 testeurs du programme bénéficient de 30 % de réduction : Essentiel à 20,30 € par mois ou 203 € par an, Pro à 27,30 € par mois ou 273 € par an, Studio à 48,30 € par mois ou 483 € par an. Cette réduction s&apos;applique tant que votre abonnement reste actif. Chaque testeur admis dispose d&apos;une place, dans la limite de 20. La réduction est perdue en cas de résiliation ou d&apos;impayé non régularisé sous 30 jours.
                  </p>
                  <p>Si vous n&apos;avez pas choisi de formule, votre compte passe en accès limité. Vous disposez alors de 30 jours pour vous abonner ou exporter vos données. Ensuite, elles sont supprimées, sauf obligation légale de conservation.</p>
                  <p>Vous bénéficiez d&apos;un remboursement intégral si vous le demandez dans les 14 jours suivant votre souscription, sans motif, à contact@ringlink.fr. Vous pouvez résilier à tout moment depuis votre compte : la résiliation prend effet à la fin de la période déjà payée, puis vous avez 30 jours pour exporter vos données.</p>
                  <p>
                    L&apos;essai est limité à un essai par prestataire. Vos données personnelles sont traitées conformément à notre{" "}
                    <Link href="/confidentialite">politique de confidentialité</Link>.
                  </p>
                </div>
              ) : null}
              {vendorStep === 13 && testerToken ? (
                <TesterSignupConsent
                  charter={charterAccepted}
                  dpa={dpaAccepted}
                  terms={termsAccepted}
                  onCharter={setCharterAccepted}
                  onDpa={setDpaAccepted}
                  onTerms={(value) => {
                    setTermsAccepted(value);
                    if (value) setTermsError(null);
                  }}
                />
              ) : null}
              {vendorStep === 13 && !testerToken ? (
                <SignupConsent
                  role="vendor"
                  checked={termsAccepted}
                  onChange={(value) => {
                    setTermsAccepted(value);
                    if (value) setTermsError(null);
                  }}
                />
              ) : null}
              {termsError ? <Alert>{termsError}</Alert> : null}
              {state.error ? <Alert>{state.error}</Alert> : null}
              {vendorStep < 13 ? (
                <button type="button" className="auth-primary" disabled={!vendorStepReady()} onClick={() => setVendorStep((value) => value + 1)}>
                  Continuer
                </button>
              ) : (
                <button
                  type="submit"
                  className="auth-primary"
                  disabled={
                    pending ||
                    !isValidEmail(email) ||
                    password.length < 8 ||
                    !category ||
                    !legalStatus ||
                    !urssafNature ||
                    !vatFranchise ||
                    !hasAccountant ||
                    businessName.trim().length < 2 ||
                    city.trim().length < 2 ||
                    firstName.trim().length < 1 || lastName.trim().length < 1
                  }
                >
                  {pending ? "Création…" : testerToken ? "Activer mon accès" : "Commencer mon essai gratuit d'un mois"}
                </button>
              )}
              {vendorStep > 0 ? (
                <button type="button" className="text-sm underline" onClick={() => setVendorStep((value) => value - 1)}>
                  Retour
                </button>
              ) : null}
            </form>
          ) : null}

          {mode === "signup" && step === "couple" ? (
            <form
              action={action}
              className="mt-8 grid gap-4"
              onSubmit={(event) => {
                if (!termsAccepted) {
                  event.preventDefault();
                  setTermsError("Acceptez les conditions générales d'utilisation.");
                }
              }}
            >
              <input type="hidden" name="next" value={nextPath || "/espace"} />
              <RoleChoice selected="couple" />
              <p className="text-sm font-medium">Partenaire 1</p>
              <FieldLike label="Prénom" name="partner_one" value={partnerOne} onChange={setPartnerOne} autoComplete="given-name" />
              <FieldLike label="Nom" name="partner_one_last" value={partnerOneLast} onChange={setPartnerOneLast} autoComplete="family-name" />
              <p className="text-sm font-medium">Partenaire 2</p>
              <FieldLike label="Prénom" name="partner_two" value={partnerTwo} onChange={setPartnerTwo} autoComplete="off" />
              <FieldLike label="Nom" name="partner_two_last" value={partnerTwoLast} onChange={setPartnerTwoLast} autoComplete="off" />
              <label className="grid gap-2 text-sm">
                Date du mariage
                <input
                  name="wedding_date"
                  lang="fr"
                  inputMode="numeric"
                  placeholder="jj/mm/aaaa"
                  autoComplete="off"
                  required
                  pattern="\d{2}/\d{2}/\d{4}"
                  title="jj/mm/aaaa"
                  value={weddingDate}
                  onChange={(event) => setWeddingDate(event.target.value)}
                  className="auth-field min-h-14 rounded-2xl border border-line bg-paper px-4 text-lg text-ink outline-none focus:border-ink"
                />
              </label>
              <label className="grid gap-2 text-sm">
                Ville
                <span className="sr-only">facultatif</span>
                <AddressInput name="city" mode="city" value={city} onValueChange={setCity} className="auth-field min-h-14 rounded-2xl px-4 text-lg" />
              </label>
              <FieldLike label="E-mail" name="email" value={email} onChange={setEmail} type="email" autoComplete="email" readOnly={Boolean(initialEmail)} />
              <SecretField value={password} onChange={setPassword} shown={shown} onToggle={() => setShown((value) => !value)} />
              <p className="text-sm font-medium">Créez votre espace couple</p>
              <p className="text-sm">Ringlink est gratuit pour les couples. Vous n&apos;avez aucun abonnement à souscrire.</p>
              <SignupConsent
                role="couple"
                checked={termsAccepted}
                onChange={(value) => {
                  setTermsAccepted(value);
                  if (value) setTermsError(null);
                }}
              />
              {termsError ? <Alert>{termsError}</Alert> : null}
              {state.error ? <Alert>{state.error}</Alert> : null}
              <button
                type="submit"
                className="auth-primary"
                disabled={
                  pending ||
                  !isValidEmail(email) ||
                  password.length < 8 ||
                  partnerOne.trim().length < 2 ||
                  partnerOneLast.trim().length < 2 ||
                  partnerTwo.trim().length < 2 ||
                  partnerTwoLast.trim().length < 2 ||
                  !weddingDate
                }
              >
                {pending ? "Création…" : "Créer mon espace gratuit"}
              </button>
              <p className="text-center text-sm text-muted">Vous avez déjà une invitation ? Ouvrez le lien reçu.</p>
            </form>
          ) : null}

          {mode === "signup" && step === "invite" ? (
            <form
              action={action}
              className="mt-8 grid gap-4"
              onSubmit={(event) => {
                if (!termsAccepted) {
                  event.preventDefault();
                  setTermsError(
                    (lockedRole ?? "couple") === "vendor"
                      ? "Acceptez les CGV et le contrat de sous-traitance des données."
                      : "Acceptez les conditions générales d'utilisation.",
                  );
                }
              }}
            >
              <input type="hidden" name="next" value={nextPath || "/espace"} />
              <RoleChoice selected={lockedRole ?? "couple"} locked={Boolean(lockedRole)} />
              <NameField defaultValue={initialFullName ?? ""} />
              <FieldLike label="E-mail" name="email" value={email} onChange={setEmail} type="email" autoComplete="email" readOnly={Boolean(initialEmail)} />
              <SecretField value={password} onChange={setPassword} shown={shown} onToggle={() => setShown((value) => !value)} />
              <SignupConsent
                role={lockedRole ?? "couple"}
                checked={termsAccepted}
                onChange={(value) => {
                  setTermsAccepted(value);
                  if (value) setTermsError(null);
                }}
              />
              {termsError ? <Alert>{termsError}</Alert> : null}
              {state.error ? <Alert>{state.error}</Alert> : null}
              <button type="submit" className="auth-primary" disabled={pending || !isValidEmail(email) || password.length < 8}>
                {pending ? "Création…" : "Créer mon compte"}
              </button>
            </form>
          ) : null}

          <p className="rl-login-legal">
            <Link href="/cgu">CGU</Link>
            {" · "}
            <Link href="/cgv">CGV</Link>
            {" · "}
            <Link href="/confidentialite">Confidentialité</Link>
            {" · "}
            <Link href="/sous-traitance">Sous-traitance</Link>
            {" · "}
            <Link href="/mentions-legales">Mentions légales</Link>
          </p>
    </RinglinkAuthShell>
  );

  function pick(value: "vendor" | "couple") {
    setStep(value);
  }

  function vendorStepReady() {
    if (vendorStep === 0) return Boolean(category);
    if (vendorStep === 1) return firstName.trim().length >= 1 && lastName.trim().length >= 1;
    if (vendorStep === 2) return Boolean(legalStatus);
    if (vendorStep === 3) return Boolean(urssafNature);
    if (vendorStep === 4) return Boolean(vatFranchise);
    if (vendorStep === 5) return Boolean(hasAccountant);
    if (vendorStep === 6) return businessName.trim().length >= 2;
    if (vendorStep === 7) return city.trim().length >= 2;
    if (vendorStep === 12) return isValidEmail(email);
    return true;
  }
}

function vendorQuestionTitle(step: number) {
  return [
    "Votre métier",
    "Votre nom",
    "Votre statut",
    "Vos cotisations",
    "Franchise de TVA",
    "Expert-comptable",
    "Nom de l'activité",
    "Votre ville",
    "Mariages par an",
    "Téléphone",
    "Instagram",
    "Site web",
    "Votre e-mail",
    "Mot de passe",
  ][step] ?? "Votre métier";
}

function ChoiceRow<T extends string>({
  options,
  value,
  onChange,
}: {
  options: readonly (readonly [T, string])[];
  value: T | "";
  onChange: (value: T) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map(([option, label]) => (
        <button
          key={option}
          type="button"
          className={value === option ? "auth-chip auth-chip-on" : "auth-chip"}
          onClick={() => onChange(option)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function NameField({ defaultValue = "" }: { defaultValue?: string }) {
  return <FieldLike label="Nom complet" name="full_name" value={defaultValue} defaultValue={defaultValue} onChange={() => undefined} autoComplete="name" uncontrolled />;
}

function SecretField({
  value,
  onChange,
  shown,
  onToggle,
}: {
  value: string;
  onChange: (value: string) => void;
  shown: boolean;
  onToggle: () => void;
}) {
  return (
    <label className="grid gap-2 text-sm">
      Mot de passe
      <span className="text-xs text-muted">8 caractères minimum.</span>
      <span className="relative">
        <input
          name="password"
          type={shown ? "text" : "password"}
          autoComplete="new-password"
          required
          minLength={8}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="auth-field min-h-14 w-full rounded-2xl border border-line bg-paper px-4 pr-24 text-lg text-ink outline-none focus:border-ink"
        />
        <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted" onClick={onToggle} aria-pressed={shown}>
          {shown ? "Masquer" : "Afficher"}
        </button>
      </span>
    </label>
  );
}

function RoleChoice({ selected, locked = true }: { selected: "vendor" | "couple"; locked?: boolean }) {
  return (
    <fieldset className="space-y-2">
      <legend className="mb-1.5 text-sm text-ink">Je suis</legend>
      <div className="grid grid-cols-2 gap-2">
        {(
          [
            ["vendor", "Prestataire"],
            ["couple", "Couple"],
          ] as const
        ).map(([value, label]) => (
          <label
            key={value}
            className="flex cursor-pointer items-center gap-2 rounded-xl border border-line bg-paper px-3 py-2.5 text-sm has-[:checked]:border-ink has-[:checked]:bg-ivory"
          >
            <input
              type="radio"
              name="role"
              value={value}
              defaultChecked={selected === value}
              disabled={locked && selected !== value}
              className="accent-ink"
              required
            />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function TesterSignupConsent({
  charter,
  dpa,
  terms,
  onCharter,
  onDpa,
  onTerms,
}: {
  charter: boolean;
  dpa: boolean;
  terms: boolean;
  onCharter: (value: boolean) => void;
  onDpa: (value: boolean) => void;
  onTerms: (value: boolean) => void;
}) {
  return (
    <div className="rl-signup-consent grid gap-2">
      <label className="flex items-start gap-2 text-sm leading-5">
        <input type="checkbox" name="charte" value="1" checked={charter} onChange={(event) => onCharter(event.target.checked)} className="mt-0.5" />
        <span>
          {TESTER_CHARTER_CHECKBOX}{" "}
          <Link href="/charte-testeurs" onClick={(event) => event.stopPropagation()}>
            charte du programme testeurs
          </Link>
        </span>
      </label>
      <label className="flex items-start gap-2 text-sm leading-5">
        <input type="checkbox" name="dpa" value="1" checked={dpa} onChange={(event) => onDpa(event.target.checked)} className="mt-0.5" />
        <span>
          {TESTER_DPA_CHECKBOX}{" "}
          <Link href="/sous-traitance" onClick={(event) => event.stopPropagation()}>
            contrat de sous-traitance
          </Link>
        </span>
      </label>
      <label className="flex items-start gap-2 text-sm leading-5">
        <input type="checkbox" name="terms" value="1" checked={terms} onChange={(event) => onTerms(event.target.checked)} className="mt-0.5" />
        <span>
          J&apos;accepte les <Link href="/cgu">CGU</Link> et les règles d&apos;utilisation des <Link href="/cgv">CGV d&apos;abonnement</Link>
        </span>
      </label>
      <p className="text-xs leading-5 text-muted">{TESTER_CONSENT_UNDER}</p>
      <p className="text-xs leading-5 text-muted">{TESTER_HOSTING_LINE}</p>
    </div>
  );
}

function SignupConsent({
  role,
  checked,
  onChange,
}: {
  role: "vendor" | "couple";
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <div className="rl-signup-consent grid gap-2">
      <label className="flex items-start gap-2 text-sm leading-5">
        <input
          type="checkbox"
          name="terms"
          value="1"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          className="mt-0.5"
        />
        <span>
          {role === "vendor" ? (
            <>
              J&apos;accepte les <Link href="/cgv" onClick={(event) => event.stopPropagation()}>CGV</Link> et le <Link href="/sous-traitance" onClick={(event) => event.stopPropagation()}>contrat de sous-traitance des données</Link>
            </>
          ) : (
            <>
              J&apos;accepte les <Link href="/cgu" onClick={(event) => event.stopPropagation()}>conditions générales d&apos;utilisation</Link>
            </>
          )}
        </span>
      </label>
      <p className="text-xs leading-5 text-muted">
        Vos données sont traitées pour gérer votre compte, voir notre{" "}
        <Link href="/confidentialite" onClick={(event) => event.stopPropagation()}>politique de confidentialité</Link>
      </p>
    </div>
  );
}

function ChosenPlan({ plan }: { plan: VendorPlan }) {
  const offer = PLAN_OFFERS.find((item) => item.id === plan);
  if (!offer) return null;
  return (
    <div className="grid gap-0.5">
      <p className="text-sm font-medium text-ink">
        {planLabel(plan)} · {formatPriceEuros(offer.cents)} / mois
      </p>
      <p className="text-xs leading-5 text-muted">Essai Pro d&apos;un mois, sans carte · −30 % fondateurs tant que l&apos;abonnement reste actif</p>
    </div>
  );
}

function FieldLike({
  label,
  name,
  value,
  onChange,
  type = "text",
  autoComplete,
  optional = false,
  readOnly = false,
  uncontrolled = false,
  defaultValue,
}: {
  label: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  autoComplete: string;
  optional?: boolean;
  readOnly?: boolean;
  uncontrolled?: boolean;
  defaultValue?: string;
}) {
  return (
    <label className="grid gap-2 text-sm">
      {label}
      {optional ? <span className="sr-only">facultatif</span> : null}
      <input
        name={name}
        type={type}
        autoComplete={autoComplete}
        required={!optional}
        readOnly={readOnly}
        {...(uncontrolled ? { defaultValue: defaultValue ?? value } : { value, onChange: (event: ChangeEvent<HTMLInputElement>) => onChange(event.target.value) })}
        className="auth-field min-h-14 rounded-2xl border border-line bg-paper px-4 text-lg text-ink outline-none focus:border-ink read-only:text-muted"
      />
    </label>
  );
}
