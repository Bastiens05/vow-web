"use client";

import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, TextInput } from "@/components/ui/field";
import { FrenchDateInput } from "@/components/ui/french-date";
import { createManualLead } from "@/server/actions/leads";

export function ManualLeadForm() {
  const [state, action, pending] = useActionState(createManualLead, {});
  return (
    <form action={action} className="grid gap-3">
      <h2 className="text-lg font-semibold tracking-tight">Ajouter un prospect</h2>
      <Field label="Noms du couple">
        <TextInput name="full_names" required placeholder="Lina et Tom" />
      </Field>
      <Field label="E-mail">
        <TextInput name="email" type="email" required placeholder="couple@exemple.fr" />
      </Field>
      <Field label="Téléphone" hint="Facultatif.">
        <TextInput name="phone" placeholder="06 00 00 00 00" />
      </Field>
      <Field label="Date du mariage" hint="Facultatif.">
        <FrenchDateInput name="wedding_date" />
      </Field>
      <Field label="Lieu" hint="Facultatif.">
        <TextInput name="place" />
      </Field>
      <Field label="Note" hint="Facultatif.">
        <TextInput name="message" />
      </Field>
      {state.error ? <Alert>{state.error}</Alert> : null}
      {state.success ? <Alert tone="success">{state.success}</Alert> : null}
      <Button type="submit" disabled={pending}>
        {pending ? "Ajout…" : "Ajouter le prospect"}
      </Button>
    </form>
  );
}
