"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, SelectInput, TextInput } from "@/components/ui/field";
import { findOverlaps, planBackwards, serviceLabel, type BeautySlot } from "@/lib/domain/beauty";
import { addBeautySlot, applyBeautyPlan, removeBeautySlot, saveDeparture } from "@/server/actions/beauty";

export function BeautyBoard({
  weddingId,
  depart,
  slots,
  editable,
  pending,
}: {
  weddingId: string;
  depart: string;
  slots: BeautySlot[];
  editable: boolean;
  pending: boolean;
}) {
  const router = useRouter();
  const [when, setWhen] = useState(depart);
  const [note, setNote] = useState("");
  const [state, action, busy] = useActionState(addBeautySlot.bind(null, weddingId), {});
  const preview = when ? planBackwards(when, slots) : slots;
  const overlaps = findOverlaps(slots.some((slot) => slot.startsAt) ? slots : preview);

  async function run(task: Promise<{ error?: string; success?: string }>) {
    const result = await task;
    setNote(result.error ?? result.success ?? "");
    if (!result.error) router.refresh();
  }

  return (
    <div className="grid min-w-0 max-w-full gap-4">
      {pending ? <Alert tone="info">Le planning sera enregistré dès que la base aura été mise à jour.</Alert> : null}
      {overlaps.map((overlap) => (
        <Alert key={overlap.message}>{overlap.message}</Alert>
      ))}
      {note ? <Alert tone={note.includes("chevauch") ? "error" : "success"}>{note}</Alert> : null}
      <section className="grid min-w-0 gap-3 rounded-3xl border border-line bg-paper p-4">
        <Field label="Départ pour la cérémonie" hint="Les créneaux sont calculés à rebours pour finir à cette heure.">
          <TextInput type="time" value={when} onChange={(event) => setWhen(event.target.value)} disabled={!editable} />
        </Field>
        {editable ? (
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button type="button" variant="secondary" onClick={() => void run(saveDeparture(weddingId, when))}>
              Enregistrer l&apos;heure
            </Button>
            <Button type="button" onClick={() => void run(applyBeautyPlan(weddingId, when, slots))} disabled={!when || slots.length === 0}>
              Calculer à rebours
            </Button>
          </div>
        ) : (
          <p className="text-sm text-muted">Lecture seule, pour caler les photos des préparatifs.</p>
        )}
      </section>
      <ul className="grid gap-2">
        {preview.map((slot) => (
          <li key={slot.id} className="grid min-w-0 gap-1 rounded-3xl border border-line bg-paper px-4 py-3 sm:grid-cols-[7rem_minmax(0,1fr)_auto] sm:items-center">
            <p className="font-serif text-2xl tabular-nums">{slot.startsAt ?? "—"}</p>
            <div className="min-w-0">
              <p className="break-words font-medium">{slot.person}</p>
              <p className="text-sm text-muted">
                {serviceLabel(slot.service)} · {slot.durationMin} min{slot.stylist ? ` · ${slot.stylist}` : ""}
              </p>
            </div>
            {editable ? (
              <button type="button" className="min-h-11 text-left text-sm text-muted underline" onClick={() => void run(removeBeautySlot(weddingId, slot.id))}>
                Retirer
              </button>
            ) : null}
          </li>
        ))}
      </ul>
      {editable ? (
        <form action={action} className="grid min-w-0 gap-3 rounded-3xl border border-line bg-paper p-4 sm:grid-cols-2">
          <Field label="Personne">
            <TextInput name="person" required maxLength={80} placeholder="Mariée, témoin, maman" />
          </Field>
          <Field label="Prestation">
            <SelectInput name="service" defaultValue="hair">
              <option value="hair">Coiffure</option>
              <option value="makeup">Maquillage</option>
            </SelectInput>
          </Field>
          <Field label="Durée (minutes)">
            <TextInput name="duration" type="number" min={10} max={180} defaultValue={45} required />
          </Field>
          <Field label="Prestataire">
            <TextInput name="stylist" maxLength={80} placeholder="Léa" />
          </Field>
          {state.error ? (
            <div className="sm:col-span-2">
              <Alert>{state.error}</Alert>
            </div>
          ) : null}
          <div className="sm:col-span-2">
            <Button type="submit" variant="secondary" disabled={busy}>
              {busy ? "Ajout…" : "Ajouter le créneau"}
            </Button>
          </div>
        </form>
      ) : null}
    </div>
  );
}
