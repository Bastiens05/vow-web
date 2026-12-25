"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, TextInput } from "@/components/ui/field";
import { addShot, moveShot, prefillShots, removeShot, saveGuestFamily, toggleShot } from "@/server/actions/shots";

export type ShotRow = {
  id: string;
  kind: "group" | "moment";
  title: string;
  people: string;
  done: boolean;
};

export function ShotList({ weddingId, shots, pending }: { weddingId: string; shots: ShotRow[]; pending: boolean }) {
  const router = useRouter();
  const [terrain, setTerrain] = useState(false);
  const [note, setNote] = useState("");
  const [state, action, busy] = useActionState(addShot.bind(null, weddingId), {});

  async function run(task: Promise<{ error?: string }>) {
    const result = await task;
    setNote(result.error ?? "");
    if (!result.error) router.refresh();
  }

  if (terrain) {
    return (
      <div className="grid min-w-0 gap-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-serif text-3xl font-normal tracking-tight">Jour J</h2>
          <button type="button" className="min-h-12 rounded-full border border-line px-4 text-sm" onClick={() => setTerrain(false)}>
            Liste
          </button>
        </div>
        <ul className="grid gap-3">
          {shots.map((shot) => (
            <li key={shot.id}>
              <label className="flex min-h-20 items-center gap-4 rounded-3xl border border-line bg-paper px-4">
                <input
                  type="checkbox"
                  className="h-8 w-8 shrink-0 accent-ink"
                  checked={shot.done}
                  onChange={(event) => void run(toggleShot(weddingId, shot.id, event.target.checked))}
                  aria-label={`${shot.done ? "Fait" : "À faire"} : ${shot.title}`}
                />
                <span className="min-w-0">
                  <span className="block break-words text-lg font-medium">{shot.title}</span>
                  {shot.people ? <span className="block break-words text-sm text-muted">{shot.people}</span> : null}
                </span>
              </label>
            </li>
          ))}
        </ul>
        {note ? <Alert>{note}</Alert> : null}
      </div>
    );
  }

  return (
    <div className="grid min-w-0 max-w-full gap-4">
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="secondary" onClick={() => void run(prefillShots(weddingId))} disabled={pending}>
          Préremplir
        </Button>
        <button type="button" className="min-h-12 rounded-full border border-line px-4 text-sm" onClick={() => setTerrain(true)}>
          Mode Jour J
        </button>
      </div>
      {pending ? <Alert tone="info">La liste sera enregistrée dès que la base aura été mise à jour.</Alert> : null}
      {note ? <Alert>{note}</Alert> : null}
      <ul className="grid gap-2">
        {shots.map((shot, index) => (
          <li key={shot.id} className="grid min-w-0 gap-2 rounded-3xl border border-line bg-paper p-3 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center">
            <div className="flex gap-2">
              <button type="button" className="min-h-11 min-w-11 rounded-full border border-line" aria-label={`Monter ${shot.title}`} disabled={index === 0} onClick={() => void run(moveShot(weddingId, shot.id, -1))}>
                ↑
              </button>
              <button type="button" className="min-h-11 min-w-11 rounded-full border border-line" aria-label={`Descendre ${shot.title}`} disabled={index === shots.length - 1} onClick={() => void run(moveShot(weddingId, shot.id, 1))}>
                ↓
              </button>
            </div>
            <div className="min-w-0">
              <p className="break-words font-medium">{shot.title}</p>
              <p className="text-xs text-muted">{shot.kind === "group" ? "Groupe" : "Moment"}</p>
              {shot.people ? <p className="break-words text-sm text-muted">{shot.people}</p> : null}
            </div>
            <button type="button" className="min-h-11 text-left text-sm text-muted underline" onClick={() => void run(removeShot(weddingId, shot.id))}>
              Supprimer
            </button>
          </li>
        ))}
      </ul>
      <form action={action} className="grid min-w-0 gap-3 rounded-3xl border border-line bg-paper p-4">
        <Field label="Ajouter">
          <TextInput name="title" required maxLength={120} placeholder="Famille Dupont, ou un moment" />
        </Field>
        <fieldset className="grid grid-cols-2 gap-2">
          <legend className="sr-only">Type</legend>
          <label className="flex min-h-12 items-center gap-2 rounded-2xl border border-line px-3 text-sm">
            <input type="radio" name="kind" value="moment" defaultChecked className="h-4 w-4 accent-ink" />
            Moment
          </label>
          <label className="flex min-h-12 items-center gap-2 rounded-2xl border border-line px-3 text-sm">
            <input type="radio" name="kind" value="group" className="h-4 w-4 accent-ink" />
            Groupe
          </label>
        </fieldset>
        <Field label="Personnes">
          <TextInput name="people" maxLength={500} placeholder="Camille, Louis" />
        </Field>
        {state.error ? <Alert>{state.error}</Alert> : null}
        <Button type="submit" variant="secondary" disabled={busy}>
          {busy ? "Ajout…" : "Ajouter"}
        </Button>
      </form>
    </div>
  );
}

export function FamilyForm({
  weddingId,
  guests,
  sideOne,
  sideTwo,
}: {
  weddingId: string;
  guests: { id: string; fullName: string }[];
  sideOne: string;
  sideTwo: string;
}) {
  const [state, action, pending] = useActionState(saveGuestFamily.bind(null, weddingId), {});
  return (
    <form action={action} className="grid min-w-0 gap-3 rounded-3xl border border-line bg-paper p-4">
      <h2 className="text-lg font-semibold tracking-tight">Familles</h2>
      <p className="text-sm text-muted">Groupez les invités à la main. Le préremplissage proposera ces groupes, en plus des noms partagés.</p>
      <Field label="Nom de la famille">
        <TextInput name="label" required maxLength={80} placeholder="Famille Martin" />
      </Field>
      <fieldset className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-2">
        <legend className="mb-2 text-sm">Côté</legend>
        <label className="flex min-h-12 items-center gap-2 rounded-2xl border border-line px-3 text-sm">
          <input type="radio" name="side" value="one" defaultChecked className="h-4 w-4 accent-ink" />
          Côté {sideOne}
        </label>
        <label className="flex min-h-12 items-center gap-2 rounded-2xl border border-line px-3 text-sm">
          <input type="radio" name="side" value="two" className="h-4 w-4 accent-ink" />
          Côté {sideTwo}
        </label>
      </fieldset>
      <fieldset>
        <legend className="text-sm">Invités</legend>
        <ul className="mt-2 grid gap-1">
          {guests.map((guest) => (
            <li key={guest.id}>
              <label className="flex min-h-11 items-center gap-2 text-sm">
                <input type="checkbox" name="guest_id" value={guest.id} className="h-4 w-4 accent-ink" />
                <span className="break-words">{guest.fullName}</span>
              </label>
            </li>
          ))}
        </ul>
      </fieldset>
      {state.error ? <Alert>{state.error}</Alert> : null}
      {state.success ? <Alert tone="success">{state.success}</Alert> : null}
      <Button type="submit" variant="secondary" disabled={pending}>
        {pending ? "Enregistrement…" : "Enregistrer la famille"}
      </Button>
    </form>
  );
}
