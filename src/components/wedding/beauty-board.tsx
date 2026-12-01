"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, SelectInput, TextInput } from "@/components/ui/field";
import { findOverlaps, planBackwards, serviceLabel, type BeautySlot, type ServiceOrder } from "@/lib/domain/beauty";
import { addBeautySlot, applyBeautyPlan, removeBeautySlot, saveBeautySlot, saveDeparture } from "@/server/actions/beauty";
import { SavedMark } from "@/components/ui/autosave";

export function BeautyBoard({
  weddingId,
  depart,
  slots,
  editable,
  pending,
  order,
}: {
  weddingId: string;
  depart: string;
  slots: BeautySlot[];
  editable: boolean;
  pending: boolean;
  order: ServiceOrder;
}) {
  const router = useRouter();
  const [when, setWhen] = useState(depart);
  const [sequence, setSequence] = useState<ServiceOrder>(order);
  const [draft, setDraft] = useState(slots);
  const [adding, setAdding] = useState<{ person: string; service: "hair" | "makeup"; duration: string; stylist: string }>({ person: "", service: "hair", duration: "45", stylist: "" });
  const [note, setNote] = useState("");
  const [state, action, busy] = useActionState(addBeautySlot.bind(null, weddingId), {});
  const typedDuration = Number(adding.duration);
  const extra: BeautySlot[] =
    adding.person.trim() && Number.isInteger(typedDuration) && typedDuration >= 10
      ? [{ id: "saisie", person: adding.person, service: adding.service, durationMin: typedDuration, stylist: adding.stylist, startsAt: null }]
      : [];
  const preview = when ? planBackwards(when, [...draft, ...extra].filter((slot) => slot.id !== "saisie" || extra.length > 0), sequence) : draft;
  const visible = preview.filter((slot) => slot.id !== "saisie");
  const overlaps = findOverlaps(preview);
  const [saved, setSaved] = useState("");

  useEffect(() => {
    setDraft(slots);
  }, [slots]);

  useEffect(() => {
    if (!editable || !/^\d{2}:\d{2}$/.test(when) || when === depart) return;
    const handle = window.setTimeout(() => {
      void saveDeparture(weddingId, when).then((result) => {
        setSaved(result.error ?? "Enregistré");
        if (!result.error) router.refresh();
      });
    }, 700);
    return () => window.clearTimeout(handle);
  }, [depart, editable, router, weddingId, when]);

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
      <SavedMark text={saved === "Enregistré" ? "Enregistré" : ""} />
      {saved && saved !== "Enregistré" ? <Alert>{saved}</Alert> : null}
      <section className="grid min-w-0 gap-3 rounded-3xl border border-line bg-paper p-4">
        <Field label="Départ pour la cérémonie" hint="Les créneaux sont calculés à rebours pour finir à cette heure.">
          <TextInput type="time" value={when} onChange={(event) => setWhen(event.target.value)} disabled={!editable} />
        </Field>
        {editable ? (
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button type="button" onClick={() => void run(applyBeautyPlan(weddingId, when, draft, sequence))} disabled={!when || draft.length === 0}>
              Calculer à rebours
            </Button>
          </div>
        ) : (
          <p className="text-sm text-muted">Lecture seule, pour caler les photos des préparatifs.</p>
        )}
        <Field label="Ordre pour une même personne">
          <SelectInput value={sequence} onChange={(event) => setSequence(event.target.value === "makeup_then_hair" ? "makeup_then_hair" : "hair_then_makeup")} disabled={!editable}>
            <option value="hair_then_makeup">Coiffure puis maquillage</option>
            <option value="makeup_then_hair">Maquillage puis coiffure</option>
          </SelectInput>
        </Field>
      </section>
      <ul className="grid gap-2">
        {visible.map((slot) => (
          <li key={slot.id} className="grid min-w-0 gap-2 rounded-3xl border border-line bg-paper px-4 py-3">
            <div className="grid min-w-0 gap-1 sm:grid-cols-[7rem_minmax(0,1fr)_auto] sm:items-center">
              <p className="font-serif text-2xl tabular-nums">{slot.startsAt ?? "—"}</p>
              <div className="min-w-0">
                <p className="break-words font-medium">{slot.person}</p>
                <p className="text-sm text-muted">{serviceLabel(slot.service)}</p>
              </div>
              {editable ? (
                <button
                  type="button"
                  className="min-h-11 text-left text-sm text-muted underline"
                  onClick={() => {
                    setDraft((current) => current.filter((item) => item.id !== slot.id));
                    void run(removeBeautySlot(weddingId, slot.id));
                  }}
                >
                  Supprimer
                </button>
              ) : null}
            </div>
            {editable ? (
              <div className="grid min-w-0 gap-2 sm:grid-cols-3">
                <Field label={`Durée de ${slot.person}`}>
                  <TextInput
                    type="number"
                    min={10}
                    max={180}
                    value={String(draft.find((item) => item.id === slot.id)?.durationMin ?? slot.durationMin)}
                    onChange={(event) => {
                      const durationMin = Number(event.target.value);
                      setDraft((current) => current.map((item) => (item.id === slot.id ? { ...item, durationMin: Number.isFinite(durationMin) ? durationMin : item.durationMin } : item)));
                      if (Number.isInteger(durationMin) && durationMin >= 10 && durationMin <= 180) {
                        void saveBeautySlot(weddingId, slot.id, {
                          durationMin,
                          stylist: draft.find((item) => item.id === slot.id)?.stylist ?? slot.stylist,
                        }).then((result) => setSaved(result.error ?? "Enregistré"));
                      }
                    }}
                  />
                </Field>
                <Field label="Prestataire">
                  <TextInput
                    value={draft.find((item) => item.id === slot.id)?.stylist ?? ""}
                    maxLength={80}
                    onChange={(event) => {
                      const stylist = event.target.value;
                      setDraft((current) => current.map((item) => (item.id === slot.id ? { ...item, stylist } : item)));
                      const durationMin = draft.find((item) => item.id === slot.id)?.durationMin ?? slot.durationMin;
                      void saveBeautySlot(weddingId, slot.id, { durationMin, stylist }).then((result) => setSaved(result.error ?? "Enregistré"));
                    }}
                  />
                </Field>
              </div>
            ) : (
              <p className="text-sm text-muted">{slot.durationMin} min{slot.stylist ? ` · ${slot.stylist}` : ""}</p>
            )}
          </li>
        ))}
      </ul>
      {editable ? (
        <form action={action} className="grid min-w-0 gap-3 rounded-3xl border border-line bg-paper p-4 sm:grid-cols-2">
          <Field label="Personne">
            <TextInput name="person" required maxLength={80} placeholder="Mariée, témoin, maman" value={adding.person} onChange={(event) => setAdding((current) => ({ ...current, person: event.target.value }))} />
          </Field>
          <Field label="Prestation">
            <SelectInput name="service" value={adding.service} onChange={(event) => setAdding((current) => ({ ...current, service: event.target.value === "makeup" ? "makeup" : "hair" }))}>
              <option value="hair">Coiffure</option>
              <option value="makeup">Maquillage</option>
            </SelectInput>
          </Field>
          <Field label="Durée (minutes)">
            <TextInput name="duration" type="number" min={10} max={180} required value={adding.duration} onChange={(event) => setAdding((current) => ({ ...current, duration: event.target.value }))} />
          </Field>
          <Field label="Prestataire">
            <TextInput name="stylist" maxLength={80} placeholder="Léa" value={adding.stylist} onChange={(event) => setAdding((current) => ({ ...current, stylist: event.target.value }))} />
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
