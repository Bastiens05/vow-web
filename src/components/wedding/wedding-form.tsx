"use client";

import { useActionState, useState } from "react";
import { PartnerFields } from "@/components/wedding/partner-fields";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { AddressInput } from "@/components/ui/address-input";
import { Field, TextInput } from "@/components/ui/field";
import { FrenchDateInput } from "@/components/ui/french-date";
import { createWedding } from "@/server/actions/weddings";

export function WeddingForm() {
  const [state, action, pending] = useActionState(createWedding, {});
  const [venue, setVenue] = useState("");
  const [city, setCity] = useState("");
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <PartnerFields />
      <Field label="Date du mariage">
        <FrenchDateInput name="wedding_date" required intent="wedding" />
      </Field>
      <Field label="Lieu">
        <AddressInput
          name="venue_name"
          mode="place"
          value={venue}
          onValueChange={setVenue}
          onPick={(item) => {
            setVenue(item.street || item.label);
            const cityLine = [item.postcode, item.city].filter(Boolean).join(" ");
            if (cityLine) setCity(cityLine);
          }}
          placeholder="Château de la Louvière"
        />
      </Field>
      <Field label="Ville du lieu">
        <AddressInput
          name="venue_city"
          mode="city"
          value={city}
          onValueChange={setCity}
          placeholder="Léognan"
        />
      </Field>
      <Field label="E-mail du couple" hint="Facultatif. L'invitation part tout de suite.">
        <TextInput name="couple_email" type="email" placeholder="maries@exemple.fr" />
      </Field>
      {state.error ? (
        <div className="sm:col-span-2">
          <Alert>{state.error}</Alert>
        </div>
      ) : null}
      <Button type="submit" disabled={pending}>
        {pending ? "Création…" : "Créer le mariage"}
      </Button>
    </form>
  );
}
