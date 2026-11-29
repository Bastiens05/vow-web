"use client";

import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button, buttonClass } from "@/components/ui/button";
import { Field, SelectInput, TextArea } from "@/components/ui/field";
import {
  ALLERGENS,
  DIETS,
  allergenLabel,
  allergenTotals,
  dietLabel,
  dietTotals,
  dietsCsv,
  type DietGuest,
} from "@/lib/domain/diets";
import { saveGuestDiet } from "@/server/actions/diets";

export function DietBoard({
  weddingId,
  guests,
  canEdit,
  pending,
}: {
  weddingId: string;
  guests: DietGuest[];
  canEdit: boolean;
  pending: boolean;
}) {
  const recorded = guests.filter((guest) => guest.recorded);
  const diets = dietTotals(recorded);
  const allergens = allergenTotals(recorded);
  const missing = guests.length - recorded.length;
  return (
    <div className="grid min-w-0 max-w-full gap-6">
      <header className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="font-serif text-4xl font-normal tracking-tight text-ink sm:text-5xl">Régimes</h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
            {canEdit
              ? "Un régime et les allergènes par invité. Le traiteur et le pâtissier de ce mariage lisent la liste. Les autres métiers ne la voient pas."
              : "Lecture seule. Le nom, le régime et les allergènes. Pas de contact."}
          </p>
        </div>
        <DietCsvButton rows={guests} />
      </header>
      {pending ? (
        <Alert tone="info">La liste sera enregistrée dès que la base aura été mise à jour.</Alert>
      ) : null}
      <section aria-labelledby="diet-totals" className="min-w-0 rounded-3xl border border-line bg-paper p-5">
        <h2 id="diet-totals" className="text-lg font-semibold tracking-tight">
          Récapitulatif
        </h2>
        <p className="mt-1 text-sm text-muted">
          {guests.length} invité{guests.length > 1 ? "s" : ""}
          {missing > 0 ? ` · ${missing} sans fiche` : ""}
        </p>
        <h3 className="mt-4 text-sm font-medium">Par régime</h3>
        {diets.length === 0 ? (
          <p className="mt-2 text-sm text-muted">Aucun régime renseigné.</p>
        ) : (
          <ul className="mt-2 flex flex-wrap gap-2">
            {diets.map((row) => (
              <li key={row.diet} className="rounded-full border border-line px-3 py-2 text-sm">
                {row.label}
                <span className="text-muted"> · {row.count}</span>
              </li>
            ))}
          </ul>
        )}
        <h3 className="mt-4 text-sm font-medium">Par allergène</h3>
        {allergens.length === 0 ? (
          <p className="mt-2 text-sm text-muted">Aucun allergène signalé.</p>
        ) : (
          <ul className="mt-2 flex flex-wrap gap-2">
            {allergens.map((row) => (
              <li key={row.allergen} className="rounded-full border border-line px-3 py-2 text-sm">
                {row.label}
                <span className="text-muted"> · {row.count}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
      <ul className="grid min-w-0 gap-3">
        {guests.map((guest) => (
          <li key={guest.guestId} className="min-w-0 rounded-3xl border border-line bg-paper p-4 sm:p-5">
            {canEdit && !pending ? (
              <GuestDietForm weddingId={weddingId} guest={guest} />
            ) : (
              <DietReadout guest={guest} />
            )}
          </li>
        ))}
      </ul>
      {guests.length === 0 ? (
        <p className="text-sm text-muted">
          {canEdit ? "Ajoutez d'abord les invités dans Pratique." : "Aucun régime n'a encore été renseigné."}
        </p>
      ) : null}
    </div>
  );
}

function DietReadout({ guest }: { guest: DietGuest }) {
  return (
    <article>
      <h2 className="break-words text-lg font-semibold tracking-tight">{guest.fullName}</h2>
      <p className="mt-1 text-sm">{guest.recorded ? dietLabel(guest.diet) : "Non renseigné"}</p>
      <p className="mt-1 break-words text-sm text-muted">
        {guest.allergens.length > 0 ? guest.allergens.map(allergenLabel).join(", ") : "Aucun allergène signalé"}
      </p>
      {guest.note ? <p className="mt-2 break-words text-sm">{guest.note}</p> : null}
    </article>
  );
}

function GuestDietForm({ weddingId, guest }: { weddingId: string; guest: DietGuest }) {
  const action = saveGuestDiet.bind(null, weddingId);
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form action={formAction} className="grid min-w-0 gap-4">
      <h2 className="break-words text-lg font-semibold tracking-tight">{guest.fullName}</h2>
      <input type="hidden" name="guest_id" value={guest.guestId} />
      <Field label="Régime">
        <SelectInput name="diet" defaultValue={guest.diet}>
          {DIETS.map((diet) => (
            <option key={diet} value={diet}>
              {dietLabel(diet)}
            </option>
          ))}
        </SelectInput>
      </Field>
      <fieldset className="min-w-0">
        <legend className="text-sm text-ink">Allergènes</legend>
        <div className="mt-2 grid grid-cols-1 gap-1 min-[420px]:grid-cols-2">
          {ALLERGENS.map((code) => (
            <label key={code} className="flex min-h-11 items-center gap-2 text-sm">
              <input
                type="checkbox"
                name="allergens"
                value={code}
                defaultChecked={guest.allergens.includes(code)}
                className="h-4 w-4 accent-ink"
              />
              {allergenLabel(code)}
            </label>
          ))}
        </div>
      </fieldset>
      <Field label="Précision" hint="Utile en cuisine. Pas d'e-mail, pas de téléphone.">
        <TextArea name="note" defaultValue={guest.note} maxLength={400} rows={3} autoComplete="off" />
      </Field>
      {state.error ? <Alert>{state.error}</Alert> : null}
      {state.success ? <Alert tone="success">{state.success}</Alert> : null}
      <div>
        <Button type="submit" disabled={pending} aria-label={`Enregistrer ${guest.fullName}`}>
          {pending ? "Enregistrement…" : "Enregistrer"}
        </Button>
      </div>
    </form>
  );
}

function DietCsvButton({ rows }: { rows: DietGuest[] }) {
  return (
    <button
      type="button"
      className={buttonClass("secondary")}
      onClick={() => {
        const blob = new Blob([dietsCsv(rows)], { type: "text/csv;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = "regimes.csv";
        link.click();
        URL.revokeObjectURL(url);
      }}
    >
      Exporter le CSV
    </button>
  );
}
