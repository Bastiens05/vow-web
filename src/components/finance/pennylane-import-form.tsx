"use client";

import { useActionState } from "react";
import { importPennylane } from "@/server/actions/pennylane";
import type { ActionState } from "@/server/actions/auth";

export function PennylaneImportForm() {
  const [state, action, pending] = useActionState(importPennylane, {} as ActionState);
  return (
    <form action={action} className="mt-6">
      <p>Historique Pennylane, en lecture seule. Export CSV des factures et devis.</p>
      <input type="file" name="file" accept=".csv,text/csv" />
      <button type="submit" disabled={pending}>
        {pending ? "Import…" : "Importer"}
      </button>
      {state.error ? <p>{state.error}</p> : null}
      {state.success ? <p>{state.success}</p> : null}
    </form>
  );
}
