"use client";

import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, TextArea, TextInput } from "@/components/ui/field";
import { saveContractBody } from "@/server/actions/quote-cycle";

export function ContractEditor({ contractId, title, body }: { contractId: string; title: string; body: string }) {
  const [state, action, pending] = useActionState(saveContractBody.bind(null, contractId), {});
  return (
    <form action={action} className="grid gap-3">
      <Field label="Titre">
        <TextInput name="title" defaultValue={title} />
      </Field>
      <Field label="Contrat" hint="Modifiable avant l'envoi. Rien n'est transmis au couple tant que vous n'avez pas cliqué sur Envoyer.">
        <TextArea name="body" defaultValue={body} className="min-h-80" />
      </Field>
      {state.error ? <Alert>{state.error}</Alert> : null}
      {state.success ? <Alert tone="success">{state.success}</Alert> : null}
      <Button type="submit" disabled={pending}>
        {pending ? "Enregistrement…" : "Enregistrer le brouillon"}
      </Button>
    </form>
  );
}
