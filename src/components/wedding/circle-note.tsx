"use client";

import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { sendCircleNote } from "@/server/actions/space";
import type { ActionState } from "@/server/actions/auth";

export function CircleNoteForm({ weddingId }: { weddingId: string }) {
  const [state, action, pending] = useActionState(sendCircleNote.bind(null, weddingId), {} as ActionState);
  return (
    <form action={action} className="mt-4 grid gap-2">
      <label className="grid gap-2 text-sm" htmlFor="circle-note">
        Message à toute l&apos;équipe
        <textarea
          id="circle-note"
          name="body"
          rows={3}
          className="min-h-20 rounded-2xl border border-line bg-transparent px-3 py-2 text-base"
          placeholder="Un horaire, un accès, une info pour tout le monde"
        />
      </label>
      {state.error ? <Alert>{state.error}</Alert> : null}
      {state.success ? <Alert tone="success">{state.success}</Alert> : null}
      <button type="submit" disabled={pending} className="inline-flex min-h-11 w-fit items-center rounded-full border border-line px-4">
        {pending ? "Envoi…" : "Envoyer au cercle"}
      </button>
    </form>
  );
}
