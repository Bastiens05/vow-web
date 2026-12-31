"use client";

import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, TextArea } from "@/components/ui/field";
import { decideReview } from "@/server/actions/ledger";

export function DecideReviewForm({ reviewId }: { reviewId: string }) {
  const [state, action, pending] = useActionState(decideReview, {});
  return (
    <form action={action} className="mt-3 grid gap-3">
      <input type="hidden" name="id" value={reviewId} />
      <Field label="Note interne">
        <TextArea name="note" maxLength={2000} placeholder="Motif de la décision, visible seulement en admin." />
      </Field>
      {state.error ? <Alert>{state.error}</Alert> : null}
      {state.success ? <Alert tone="success">{state.success}</Alert> : null}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" name="decision" value="published" disabled={pending}>
          Maintenir l&apos;avis
        </Button>
        <Button type="submit" name="decision" value="rejected" variant="danger" disabled={pending}>
          Retirer l&apos;avis
        </Button>
      </div>
    </form>
  );
}
