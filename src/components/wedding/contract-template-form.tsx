"use client";

import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, TextArea, TextInput } from "@/components/ui/field";
import { DEFAULT_CONTRACT_BODY } from "@/lib/domain/contract-merge";
import { saveContractTemplate } from "@/server/actions/quote-cycle";

export function ContractTemplateForm({ title, body }: { title: string; body: string }) {
  const [state, action, pending] = useActionState(saveContractTemplate, {});
  return (
    <form action={action} className="grid gap-3">
      <Field label="Titre">
        <TextInput name="title" defaultValue={title || "Contrat de prestation"} />
      </Field>
      <Field label="Modèle" hint="Champs fusionnés : {{couple}}, {{date}}, {{lieu}}, {{prestations}}, {{montant}}, {{acompte}}, {{solde}}, {{prestataire}}, {{devis}}.">
        <TextArea name="body" defaultValue={body || DEFAULT_CONTRACT_BODY} className="min-h-64" />
      </Field>
      {state.error ? <Alert>{state.error}</Alert> : null}
      {state.success ? <Alert tone="success">{state.success}</Alert> : null}
      <Button type="submit" disabled={pending}>
        {pending ? "Enregistrement…" : "Enregistrer le modèle"}
      </Button>
    </form>
  );
}
