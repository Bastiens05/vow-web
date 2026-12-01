"use client";

import { useActionState, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { saveQuickReplies } from "@/server/actions/quick-replies";

export function QuickRepliesForm({ replies }: { replies: string[] }) {
  const [rows, setRows] = useState(replies.length > 0 ? replies : [""]);
  const [state, action, pending] = useActionState(saveQuickReplies, {});
  return (
    <form action={action} className="space-y-3">
      <ul className="space-y-2">
        {rows.map((row, index) => (
          <li key={index} className="flex items-center gap-2">
            <label className="sr-only" htmlFor={`quick-reply-${index}`}>
              Réponse {index + 1}
            </label>
            <input
              id={`quick-reply-${index}`}
              name="body"
              value={row}
              maxLength={180}
              onChange={(event) => setRows((current) => current.map((value, item) => (item === index ? event.target.value : value)))}
              className="min-h-11 min-w-0 flex-1 rounded-2xl border border-line bg-paper px-3 text-base text-ink"
            />
            {rows.length > 1 ? (
              <button
                type="button"
                className="inline-flex min-h-11 items-center px-2 text-sm text-muted underline"
                onClick={() => setRows((current) => current.filter((_, item) => item !== index))}
              >
                Supprimer
              </button>
            ) : null}
          </li>
        ))}
      </ul>
      {rows.length < 5 ? (
        <button
          type="button"
          className="inline-flex min-h-11 items-center text-sm font-medium text-ink underline"
          onClick={() => setRows((current) => [...current, ""])}
        >
          Ajouter une réponse
        </button>
      ) : null}
      <Button type="submit" disabled={pending}>
        {pending ? "Enregistrement…" : "Enregistrer"}
      </Button>
      {state.error ? <Alert>{state.error}</Alert> : null}
      {state.success ? <p className="text-sm text-muted">{state.success}</p> : null}
    </form>
  );
}
