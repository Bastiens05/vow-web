"use client";

import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, TextInput } from "@/components/ui/field";
import { WITHDRAWAL_WAIVER_LABEL } from "@/lib/domain/quote-legal-copy";
import { signContract } from "@/server/actions/quote-cycle";

export function ContractSignForm({ contractId }: { contractId: string }) {
  const [state, action, pending] = useActionState(signContract, {});
  return (
    <form action={action} className="grid gap-3 rounded-2xl border border-line bg-ivory p-4">
      <input type="hidden" name="contract_id" value={contractId} />
      <p className="text-sm leading-6">
        Signature électronique avec dossier de preuve : nom, consentement, horodatage serveur, adresse IP, navigateur et empreinte SHA-256 du PDF.
      </p>
      <Field label="Nom du signataire">
        <TextInput name="signer_name" required placeholder="Camille Martin" />
      </Field>
      <label className="flex min-h-11 items-start gap-3 text-sm leading-6">
        <input type="checkbox" name="consent" className="mt-1 h-5 w-5" required />
        Je consens à signer ce contrat électroniquement. J&apos;ai reçu le formulaire de rétractation.
      </label>
      <label className="flex min-h-11 items-start gap-3 text-sm leading-6">
        <input type="checkbox" name="withdrawal_waiver" className="mt-1 h-5 w-5" />
        {WITHDRAWAL_WAIVER_LABEL}
      </label>
      {state.error ? <Alert>{state.error}</Alert> : null}
      {state.success ? <Alert tone="success">{state.success}</Alert> : null}
      <Button type="submit" disabled={pending}>
        {pending ? "Signature…" : "Signer"}
      </Button>
    </form>
  );
}
