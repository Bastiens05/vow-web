"use client";

import { useActionState } from "react";
import { saveNextInvoiceNumber } from "@/server/actions/pennylane";
import type { ActionState } from "@/server/actions/auth";

export function NextInvoiceForm({ suggested }: { suggested: number }) {
  const [state, action, pending] = useActionState(saveNextInvoiceNumber, {} as ActionState);
  return (
    <form action={action} className="row">
      <div className="grow">
        Prochain numéro de facture
        <small>Contrôle : le numéro suit le dernier numéro Ringlink ou Pennylane, sans trou.</small>
      </div>
      <input name="next" type="number" min={1} defaultValue={suggested} />
      <button className="btn small" type="submit" disabled={pending}>
        Enregistrer
      </button>
      {state.error ? <p>{state.error}</p> : null}
      {state.success ? <p>{state.success}</p> : null}
    </form>
  );
}
