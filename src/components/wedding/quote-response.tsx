"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, TextArea } from "@/components/ui/field";
import { respondToQuote } from "@/server/actions/ledger";

export function QuoteResponse({
  quoteId,
  weddingId,
  title,
  options = [],
  assignmentText = "",
}: {
  quoteId: string;
  weddingId: string;
  title: string;
  options?: { id: string; title: string }[];
  assignmentText?: string;
}) {
  const [mode, setMode] = useState<"accept" | "refuse" | null>(null);
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={() => setMode("accept")}>
          Accepter
        </Button>
        <Button type="button" variant="secondary" onClick={() => setMode("refuse")}>
          Refuser
        </Button>
      </div>
      {mode === "accept" ? (
        <form action={respondToQuote} className="grid gap-3 rounded-2xl border border-line p-4">
          <input type="hidden" name="id" value={quoteId} />
          <input type="hidden" name="wedding_id" value={weddingId} />
          <input type="hidden" name="accept" value="yes" />
          <p className="text-sm leading-6">Confirmer l&apos;acceptation du devis « {title} » ?</p>
          {options.map((option) => (
            <label key={option.id} className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="option_id" value={option.id} />
              {option.title}
            </label>
          ))}
          {assignmentText ? (
            <>
              <pre className="whitespace-pre-wrap text-sm leading-6">{assignmentText}</pre>
              <label className="flex items-start gap-2 text-sm">
                <input type="checkbox" name="assignment_accept" required />
                J&apos;accepte la cession de droits d&apos;auteur décrite ci-dessus.
              </label>
            </>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <Button type="submit">Confirmer l&apos;acceptation</Button>
            <Button type="button" variant="ghost" onClick={() => setMode(null)}>
              Annuler
            </Button>
          </div>
        </form>
      ) : null}
      {mode === "refuse" ? (
        <form action={respondToQuote} className="grid gap-3 rounded-2xl border border-line p-4">
          <input type="hidden" name="id" value={quoteId} />
          <input type="hidden" name="wedding_id" value={weddingId} />
          <input type="hidden" name="accept" value="no" />
          <p className="text-sm leading-6">Confirmer le refus du devis « {title} » ?</p>
          <Field label="Motif" hint="Facultatif.">
            <TextArea name="reason" className="min-h-20" />
          </Field>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" variant="secondary">
              Confirmer le refus
            </Button>
            <Button type="button" variant="ghost" onClick={() => setMode(null)}>
              Annuler
            </Button>
          </div>
        </form>
      ) : null}
    </div>
  );
}
