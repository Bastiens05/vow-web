"use client";

import { useActionState, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, SelectInput, TextArea } from "@/components/ui/field";
import { FEEDBACK_CATEGORIES, FEEDBACK_MASK_HINT } from "@/lib/domain/beta-testers";
import type { ActionState } from "@/server/actions/auth";
import { submitBetaFeedback } from "@/server/actions/beta-feedback";

const initial: ActionState = {};

export function TesterFeedback() {
  const [open, setOpen] = useState(false);
  const [pageUrl, setPageUrl] = useState("");
  const [viewport, setViewport] = useState("");
  const [state, action, pending] = useActionState(submitBetaFeedback, initial);

  function openPanel() {
    setPageUrl(window.location.href);
    setViewport(`${window.innerWidth}x${window.innerHeight}`);
    setOpen(true);
  }

  return (
    <>
      <button
        type="button"
        className="tester-feedback-btn"
        onClick={openPanel}
      >
        Votre avis
      </button>
      {open ? (
        <div className="tester-feedback-panel" role="dialog" aria-labelledby="tester-feedback-title">
          <div className="tester-feedback-card">
            <div className="flex items-start justify-between gap-3">
              <h2 id="tester-feedback-title" className="text-lg font-semibold tracking-tight">
                Votre avis
              </h2>
              <button type="button" className="text-sm underline" onClick={() => setOpen(false)}>
                Fermer
              </button>
            </div>
            <form action={action} className="mt-4 grid gap-3">
              <input type="hidden" name="page_url" value={pageUrl} />
              <input type="hidden" name="viewport" value={viewport} />
              <Field label="Catégorie">
                <SelectInput name="category" defaultValue="bug" required>
                  {FEEDBACK_CATEGORIES.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                </SelectInput>
              </Field>
              <Field label="Votre message">
                <TextArea name="body" required />
              </Field>
              <Field label="Capture d'écran" hint="Facultatif. Image de 5 Mo maximum.">
                <input name="screenshot" type="file" accept="image/jpeg,image/png,image/webp" className="text-sm" />
              </Field>
              <p className="text-xs leading-5 text-muted">{FEEDBACK_MASK_HINT}</p>
              {state.error ? <Alert>{state.error}</Alert> : null}
              {state.success ? <Alert tone="success">{state.success}</Alert> : null}
              <Button type="submit" disabled={pending}>
                {pending ? "Envoi…" : "Envoyer"}
              </Button>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
}
