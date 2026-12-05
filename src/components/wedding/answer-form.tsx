"use client";

import { useActionState, useRef } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { SavedMark, useDebouncedSubmit } from "@/components/ui/autosave";
import { Field, SelectInput, TextArea, TextInput } from "@/components/ui/field";
import { FrenchDateInput } from "@/components/ui/french-date";
import { isQuestionField, type QuestionFieldType } from "@/lib/domain/questions";
import { saveAnswers } from "@/server/actions/daypack";

export type AnswerItem = {
  id: string;
  prompt: string;
  answer: string;
  draft: string;
  field: QuestionFieldType;
  choices: string;
};

export function AnswerForm({
  weddingId,
  questionnaireId,
  items,
}: {
  weddingId: string;
  questionnaireId: string;
  items: AnswerItem[];
}) {
  const [state, action, pending] = useActionState(saveAnswers.bind(null, weddingId, questionnaireId), {});
  const { form, schedule } = useDebouncedSubmit();
  const draft = useRef<HTMLButtonElement>(null);
  return (
    <form ref={form} action={action} onChange={() => schedule(draft.current)} className="mt-4 grid min-w-0 gap-4">
      {items.map((item) => (
        <QuestionControl key={item.id} item={item} />
      ))}
      {state.error ? <Alert>{state.error}</Alert> : null}
      <SavedMark text={state.success === "Réponses envoyées." ? "Réponses envoyées." : pending ? "Enregistrement…" : state.success ? "Enregistré" : ""} />
      <button ref={draft} type="submit" name="intent" value="draft" className="sr-only">
        Enregistrer le brouillon
      </button>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button type="submit" name="intent" value="send" disabled={pending}>
          Envoyer les réponses
        </Button>
      </div>
    </form>
  );
}

function QuestionControl({ item }: { item: AnswerItem }) {
  const value = item.draft || item.answer;
  const field = isQuestionField(item.field) ? item.field : "text";
  if (field === "yesno") {
    return (
      <fieldset className="min-w-0">
        <legend className="text-sm text-ink">{item.prompt}</legend>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {["Oui", "Non"].map((choice) => (
            <label key={choice} className="flex min-h-12 items-center gap-2 rounded-2xl border border-line px-3 text-sm">
              <input type="radio" name={item.id} value={choice} defaultChecked={value === choice} className="h-4 w-4 accent-ink" />
              {choice}
            </label>
          ))}
        </div>
      </fieldset>
    );
  }
  if (field === "choice") {
    const options = item.choices.split("\n").map((choice) => choice.trim()).filter(Boolean);
    return (
      <Field label={item.prompt}>
        <SelectInput name={item.id} defaultValue={value}>
          <option value="">Choisir</option>
          {options.map((choice) => (
            <option key={choice} value={choice}>
              {choice}
            </option>
          ))}
        </SelectInput>
      </Field>
    );
  }
  if (field === "date") {
    return (
      <Field label={item.prompt}>
        <FrenchDateInput name={item.id} defaultValue={value} />
      </Field>
    );
  }
  return (
    <Field label={item.prompt}>
      <TextArea name={item.id} defaultValue={value} />
    </Field>
  );
}
