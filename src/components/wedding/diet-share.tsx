"use client";

import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { setDietShare } from "@/server/actions/diets";
import type { ActionState } from "@/server/actions/auth";

export function DietShareForm({ weddingId, shared }: { weddingId: string; shared: boolean }) {
  const [state, action, pending] = useActionState(setDietShare.bind(null, weddingId), {} as ActionState);
  return (
    <form action={action} className="rounded-3xl border border-line bg-paper p-5">
      <h2 className="text-lg font-semibold tracking-tight">Partage avec le traiteur</h2>
      <p className="mt-2 text-sm leading-6 text-muted">
        Donnée de santé. Le traiteur reçoit des totaux, par exemple « 8 végétariens, 2 sans gluten ». Jamais un nom.
      </p>
      <label className="mt-4 flex min-h-11 items-start gap-3 text-sm">
        <input type="checkbox" name="diet_share" defaultChecked={shared} className="mt-1 h-4 w-4 accent-ink" />
        <span>J&apos;autorise le partage de ces totaux avec le traiteur de ce mariage.</span>
      </label>
      {state.error ? <div className="mt-3"><Alert>{state.error}</Alert></div> : null}
      {state.success ? <div className="mt-3"><Alert tone="success">{state.success}</Alert></div> : null}
      <button type="submit" disabled={pending} className="mt-4 inline-flex min-h-11 items-center rounded-full bg-ink px-4 text-ivory">
        {pending ? "Enregistrement…" : "Enregistrer l'accord"}
      </button>
    </form>
  );
}
