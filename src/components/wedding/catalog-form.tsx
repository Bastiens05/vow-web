"use client";

import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, SelectInput, TextArea, TextInput } from "@/components/ui/field";
import { saveCatalogItem } from "@/server/actions/quote-cycle";

export function CatalogForm() {
  const [state, action, pending] = useActionState(saveCatalogItem, {});
  return (
    <form action={action} className="grid gap-3">
      <Field label="Titre">
        <TextInput name="title" required />
      </Field>
      <Field label="Description">
        <TextArea name="description" />
      </Field>
      <Field label="Prix unitaire (€)">
        <TextInput name="price" required inputMode="decimal" />
      </Field>
      <Field label="Quantité par défaut">
        <TextInput name="quantity" defaultValue="1" inputMode="decimal" />
      </Field>
      <Field label="Type">
        <SelectInput name="kind" defaultValue="service">
          <option value="service">Prestation</option>
          <option value="option">Option</option>
          <option value="copyright">Cession de droits d&apos;auteur</option>
          <option value="generic">Ligne générique</option>
        </SelectInput>
      </Field>
      {state.error ? <Alert>{state.error}</Alert> : null}
      {state.success ? <Alert tone="success">{state.success}</Alert> : null}
      <Button type="submit" disabled={pending}>
        {pending ? "Ajout…" : "Ajouter au catalogue"}
      </Button>
    </form>
  );
}
