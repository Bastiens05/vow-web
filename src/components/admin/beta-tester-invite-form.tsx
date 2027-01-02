"use client";

import { useActionState, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, SelectInput, TextArea, TextInput } from "@/components/ui/field";
import { VENDOR_CATEGORIES, categoryLabel } from "@/lib/domain/categories";
import type { ActionState } from "@/server/actions/auth";
import { createBetaTesterInvite } from "@/server/actions/beta-testers";

const initial: ActionState = {};

export function BetaTesterInviteForm({
  disabled,
  lifetimeDisabled,
}: {
  disabled?: boolean;
  lifetimeDisabled?: boolean;
}) {
  const [state, action, pending] = useActionState(createBetaTesterInvite, initial);
  const [lifetime, setLifetime] = useState(false);
  return (
    <form action={action} className="grid gap-4">
      <Field label="Nom">
        <TextInput name="name" autoComplete="off" required />
      </Field>
      <Field label="E-mail" hint="Facultatif.">
        <TextInput name="email" type="email" autoComplete="off" />
      </Field>
      <Field label="Métier">
        <SelectInput name="trade" defaultValue="photographer">
          {VENDOR_CATEGORIES.map((value) => (
            <option key={value} value={value}>
              {categoryLabel(value)}
            </option>
          ))}
        </SelectInput>
      </Field>
      <Field label="Note" hint="Facultatif. Visible seulement dans l'administration.">
        <TextArea name="note" />
      </Field>
      <label className="flex items-start gap-2 text-sm leading-5">
        <input
          type="checkbox"
          name="lifetime_studio"
          value="1"
          checked={lifetime}
          disabled={lifetimeDisabled}
          onChange={(event) => setLifetime(event.target.checked)}
          className="mt-0.5"
        />
        <span>Studio offert à vie</span>
      </label>
      {state.error ? <Alert>{state.error}</Alert> : null}
      {state.success ? <Alert tone="success">{state.success}</Alert> : null}
      <Button type="submit" disabled={pending || (lifetime ? Boolean(lifetimeDisabled) : Boolean(disabled))}>
        {pending ? "Création…" : "Créer le lien"}
      </Button>
    </form>
  );
}
