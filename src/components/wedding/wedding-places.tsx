"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AddressInput } from "@/components/ui/address-input";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { AddressSuggestion } from "@/lib/domain/address";
import { PLACE_KINDS, placeKindLabel, type PlaceKind } from "@/lib/domain/places";
import { removeWeddingPlace, saveWeddingPlace, type WeddingPlace } from "@/server/actions/places";

export function WeddingPlaces({
  weddingId,
  places,
  extras = [],
  canEdit,
  pending,
}: {
  weddingId: string;
  places: WeddingPlace[];
  extras?: string[];
  canEdit: boolean;
  pending: boolean;
}) {
  const router = useRouter();
  const [kind, setKind] = useState<PlaceKind>("ceremony");
  const [label, setLabel] = useState("");
  const [point, setPoint] = useState<{ latitude: number; longitude: number } | null>(null);
  const [state, action, busy] = useActionState(saveWeddingPlace, {});
  const previous = useRef<WeddingPlace | null>(null);
  const [undo, setUndo] = useState<null | { mode: "added"; id: string; previous: WeddingPlace | null } | { mode: "removed"; place: WeddingPlace }>(null);
  const sawBusy = useRef(false);

  useEffect(() => {
    if (busy) {
      sawBusy.current = true;
      return;
    }
    if (!sawBusy.current) return;
    sawBusy.current = false;
    if (!state.success || !state.placeId) return;
    setUndo({ mode: "added", id: state.placeId, previous: previous.current });
  }, [busy, state.placeId, state.success]);

  async function undoLast() {
    const current = undo;
    setUndo(null);
    if (!current) return;
    if (current.mode === "removed") {
      const form = new FormData();
      form.set("wedding_id", weddingId);
      form.set("kind", current.place.kind);
      form.set("label", current.place.label);
      form.set("latitude", String(current.place.latitude));
      form.set("longitude", String(current.place.longitude));
      await saveWeddingPlace({}, form);
    } else if (current.previous) {
      const form = new FormData();
      form.set("wedding_id", weddingId);
      form.set("kind", current.previous.kind);
      form.set("label", current.previous.label);
      form.set("latitude", String(current.previous.latitude));
      form.set("longitude", String(current.previous.longitude));
      await saveWeddingPlace({}, form);
    } else {
      const form = new FormData();
      form.set("wedding_id", weddingId);
      form.set("id", current.id);
      await removeWeddingPlace(form);
    }
    router.refresh();
  }

  async function remove(place: WeddingPlace) {
    const form = new FormData();
    form.set("wedding_id", weddingId);
    form.set("id", place.id);
    await removeWeddingPlace(form);
    setUndo({ mode: "removed", place });
    router.refresh();
  }

  function pick(item: AddressSuggestion) {
    setLabel(item.label);
    setPoint({ latitude: item.latitude, longitude: item.longitude });
  }

  return (
    <section className="min-w-0">
      <h2 className="text-lg font-semibold tracking-tight">Lieux</h2>
      <p className="mt-1 text-sm leading-6 text-muted">
        Cérémonie, réception, hébergements et préparatifs. Le couple les écrit. Les prestataires du mariage les voient.
      </p>
      {pending && canEdit ? (
        <p className="mt-3 text-sm text-muted">Les lieux seront enregistrés dès que la base aura été mise à jour. La recherche d&apos;adresse, elle, fonctionne.</p>
      ) : null}
      {places.length === 0 && extras.length === 0 ? <p className="mt-4 text-sm text-muted">Aucun lieu enregistré.</p> : null}
      <ul className="mt-4 grid min-w-0 gap-2">
        {places.map((place) => (
          <li key={place.id} className="min-w-0 rounded-2xl border border-line bg-paper px-3 py-3">
            <p className="text-sm font-medium">{placeKindLabel(place.kind)}</p>
            <p className="mt-1 break-words text-sm text-muted">{place.label}</p>
            {canEdit ? (
              <button type="button" className="mt-2 min-h-11 text-xs text-muted" onClick={() => void remove(place)}>
                Supprimer
              </button>
            ) : null}
          </li>
        ))}
        {extras.map((label) => (
          <li key={label} className="min-w-0 rounded-2xl border border-line bg-paper px-3 py-3">
            <p className="break-words text-sm text-ink">{label}</p>
          </li>
        ))}
      </ul>
      {canEdit ? (
        <form
          action={action}
          className="mt-4 grid min-w-0 gap-3"
          onSubmit={() => {
            previous.current = places.find((place) => place.kind === kind) ?? null;
          }}
        >
          <input type="hidden" name="wedding_id" value={weddingId} />
          <input type="hidden" name="kind" value={kind} />
          <input type="hidden" name="latitude" value={point?.latitude ?? ""} />
          <input type="hidden" name="longitude" value={point?.longitude ?? ""} />
          <div className="flex min-w-0 max-w-full flex-wrap gap-2 pb-1">
            {PLACE_KINDS.map((value) => (
              <button
                key={value}
                type="button"
                className={value === kind ? "auth-chip auth-chip-on shrink-0" : "auth-chip shrink-0"}
                onClick={() => setKind(value)}
              >
                {placeKindLabel(value)}
              </button>
            ))}
          </div>
          <AddressInput
            name="label"
            value={label}
            onValueChange={(next) => {
              setLabel(next);
              setPoint(null);
            }}
            onPick={pick}
            weddingId={weddingId}
            placeholder="Adresse du lieu"
            required
          />
          {state.error ? <Alert>{state.error}</Alert> : null}
          {state.success ? <Alert tone="success">{state.success}</Alert> : null}
          <Button type="submit" disabled={busy} className="w-fit">
            {busy ? "Enregistrement…" : "Enregistrer le lieu"}
          </Button>
        </form>
      ) : null}
      {undo ? (
        <div className="fixed inset-x-4 bottom-24 z-50 flex items-center justify-between gap-3 rounded-2xl bg-ink px-4 py-3 text-sm text-ivory md:bottom-8 md:left-auto md:right-8 md:w-96" role="status">
          <p>{undo.mode === "removed" ? "Lieu supprimé" : "Lieu enregistré"}</p>
          <button type="button" className="min-h-11" onClick={() => void undoLast()}>
            Annuler
          </button>
        </div>
      ) : null}
    </section>
  );
}
