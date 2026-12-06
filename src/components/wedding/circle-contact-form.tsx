"use client";

import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { addCircleContact, removeCircleContact } from "@/server/actions/circle";
import type { ActionState } from "@/server/actions/auth";

export function CircleContactForm({ weddingId }: { weddingId: string }) {
  const [state, action, pending] = useActionState(addCircleContact.bind(null, weddingId), {} as ActionState);
  return (
    <form action={action} className="mt-4 grid gap-3">
      <h2 className="text-lg font-medium">Contact sans compte</h2>
      <p className="text-sm text-muted">
        Pâtissier, officiant, papetier… Il apparaît dans le cercle et sur le Jour J. Ce n&apos;est pas un métier de l&apos;inscription.
      </p>
      <label className="grid gap-1 text-sm">
        Nom
        <input name="name" required className="min-h-11 rounded-2xl border border-line bg-transparent px-3" />
      </label>
      <label className="grid gap-1 text-sm">
        Métier
        <input name="trade" required placeholder="Officiant" className="min-h-11 rounded-2xl border border-line bg-transparent px-3" />
      </label>
      <label className="grid gap-1 text-sm">
        Téléphone
        <input name="phone" type="tel" className="min-h-11 rounded-2xl border border-line bg-transparent px-3" />
      </label>
      {state.error ? <Alert>{state.error}</Alert> : null}
      {state.success ? <Alert tone="success">{state.success}</Alert> : null}
      <button type="submit" disabled={pending} className="inline-flex min-h-11 w-fit items-center rounded-full border border-line px-4">
        {pending ? "Ajout…" : "Ajouter au cercle"}
      </button>
    </form>
  );
}

export function RemoveCircleContactButton({ weddingId, contactId }: { weddingId: string; contactId: string }) {
  const [state, action, pending] = useActionState((_prev: ActionState) => removeCircleContact(weddingId, contactId), {} as ActionState);
  return (
    <form action={action}>
      <button type="submit" disabled={pending} className="inline-flex min-h-11 items-center text-sm underline">
        {pending ? "Retrait…" : "Retirer"}
      </button>
      {state.error ? <Alert>{state.error}</Alert> : null}
    </form>
  );
}
