"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, SelectInput, TextArea, TextInput } from "@/components/ui/field";
import { VENDOR_CATEGORIES, categoryLabel } from "@/lib/domain/categories";
import { TESTER_APPLICATION_WHY_MAX } from "@/lib/domain/beta-testers";
import { WEDDING_VOLUMES } from "@/lib/domain/volume";
import { CONTACT_MAILTO } from "@/lib/contact";
import type { ActionState } from "@/server/actions/auth";
import { submitTesterApplication } from "@/server/actions/tester-applications";

const initial: ActionState = {};

export function TesterApplicationForm({ closed }: { closed: boolean }) {
  const [state, action, pending] = useActionState(submitTesterApplication, initial);
  if (closed) {
    return <p className="text-sm leading-6">Liste d&apos;attente</p>;
  }
  return (
    <form action={action} className="grid gap-4">
      <div className="hidden" aria-hidden="true">
        <label>
          Site de l&apos;entreprise
          <input name="company_website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Prénom">
          <TextInput name="first_name" autoComplete="given-name" required />
        </Field>
        <Field label="Nom">
          <TextInput name="last_name" autoComplete="family-name" required />
        </Field>
      </div>
      <Field label="Métier">
        <SelectInput name="trade" defaultValue="photographer">
          {VENDOR_CATEGORIES.map((value) => (
            <option key={value} value={value}>
              {categoryLabel(value)}
            </option>
          ))}
        </SelectInput>
      </Field>
      <Field label="Ville / département">
        <TextInput name="city" autoComplete="address-level2" required />
      </Field>
      <Field label="E-mail">
        <TextInput name="email" type="email" autoComplete="email" required />
      </Field>
      <Field label="Instagram ou site" hint="Facultatif.">
        <TextInput name="website" autoComplete="url" />
      </Field>
      <Field label="Mariages par an">
        <SelectInput name="weddings_per_year" defaultValue="" required>
          <option value="" disabled>
            Choisir
          </option>
          {WEDDING_VOLUMES.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </SelectInput>
      </Field>
      <Field label="Pourquoi Ringlink ?" hint={`Facultatif. ${TESTER_APPLICATION_WHY_MAX} caractères maximum.`}>
        <TextArea name="why" maxLength={TESTER_APPLICATION_WHY_MAX} />
      </Field>
      <label className="flex items-start gap-2 text-sm leading-5">
        <input type="checkbox" name="rgpd" value="1" className="mt-0.5" required />
        <span>
          J&apos;accepte que mes données soient traitées pour étudier ma candidature, selon la{" "}
          <Link href="/confidentialite">politique de confidentialité</Link>.
        </span>
      </label>
      {state.error ? <Alert>{state.error}</Alert> : null}
      {state.success ? <Alert tone="success">{state.success}</Alert> : null}
      <Button type="submit" disabled={pending}>
        {pending ? "Envoi…" : "Envoyer ma candidature"}
      </Button>
      <p className="text-xs leading-5 text-muted">
        Vos données servent uniquement à étudier votre candidature au programme testeurs Ringlink. Elles sont supprimées 6 mois après la fin du programme si vous n&apos;êtes pas retenu. Vous pouvez y accéder ou demander leur suppression à l&apos;adresse{" "}
        <a href={CONTACT_MAILTO}>contact</a>
        {". "}
        <Link href="/confidentialite">Politique de confidentialité</Link>
      </p>
    </form>
  );
}
