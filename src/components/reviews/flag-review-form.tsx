"use client";

import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, SelectInput, TextArea } from "@/components/ui/field";
import { REVIEW_FLAG_REASONS } from "@/lib/domain/reviews";
import { flagReview } from "@/server/actions/ledger";

export function FlagReviewForm({ reviewId }: { reviewId: string }) {
  const [state, action, pending] = useActionState(flagReview, {});
  return (
    <form action={action} className="mt-3 grid gap-3">
      <input type="hidden" name="id" value={reviewId} />
      <Field label="Motif">
        <SelectInput name="reason" required defaultValue="">
          <option value="" disabled>
            Choisir un motif
          </option>
          {REVIEW_FLAG_REASONS.map((reason) => (
            <option key={reason.id} value={reason.id}>
              {reason.label}
            </option>
          ))}
        </SelectInput>
      </Field>
      <Field label="Commentaire">
        <TextArea name="comment" required minLength={2} maxLength={2000} placeholder="Pourquoi cet avis doit être examiné." />
      </Field>
      {state.error ? <Alert>{state.error}</Alert> : null}
      {state.success ? <Alert tone="success">{state.success}</Alert> : null}
      <Button type="submit" variant="secondary" disabled={pending}>
        {pending ? "Envoi…" : "Signaler l'avis"}
      </Button>
    </form>
  );
}
