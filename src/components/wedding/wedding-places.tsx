"use client";

import { useActionState, useState } from "react";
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
  const [kind, setKind] = useState<PlaceKind>("ceremony");
  const [label, setLabel] = useState("");
  const [point, setPoint] = useState<{ latitude: number; longitude: number } | null>(null);
  const [state, action, busy] = useActionState(saveWeddingPlace, {});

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
              <form action={removeWeddingPlace} className="mt-2">
                <input type="hidden" name="wedding_id" value={weddingId} />
                <input type="hidden" name="id" value={place.id} />
                <Button type="submit" variant="ghost">
                  Retirer
                </Button>
              </form>
            ) : null}
          </li>
        ))}
        {extras.map((label) => (
          <li key={label} className="min-w-0 rounded-2xl border border-line bg-paper px-3 py-3">
            <p className="break-words text-sm">{label}</p>
          </li>
        ))}
      </ul>
      {canEdit ? (
        <form action={action} className="mt-4 grid min-w-0 gap-3">
          <input type="hidden" name="wedding_id" value={weddingId} />
          <input type="hidden" name="kind" value={kind} />
          <input type="hidden" name="latitude" value={point?.latitude ?? ""} />
          <input type="hidden" name="longitude" value={point?.longitude ?? ""} />
          <div className="flex min-w-0 max-w-full gap-2 overflow-x-auto pb-1">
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
    </section>
  );
}
