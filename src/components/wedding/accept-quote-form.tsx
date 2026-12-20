"use client";

import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { acceptQuote } from "@/server/actions/quotes";

export function AcceptQuoteForm({ quoteId, weddingId }: { quoteId: string; weddingId: string }) {
  const [state, action, pending] = useActionState(async (_prev: { error?: string; success?: string }, formData: FormData) => acceptQuote(formData), {});
  return (
    <form action={action} className="grid gap-2">
      <input type="hidden" name="id" value={quoteId} />
      <input type="hidden" name="wedding_id" value={weddingId} />
      <Button type="submit" disabled={pending}>{pending ? "Acceptation…" : "Accepter le devis"}</Button>
      {state.error ? <Alert>{state.error}</Alert> : null}
      {state.success ? <p className="text-sm" role="status">{state.success}</p> : null}
    </form>
  );
}
