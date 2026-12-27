"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const READY = ["Facture Léa & Hugo", "Relevé du compte professionnel", "Ticket de péage rapproché"];
const MISSING = ["Facture d'achat du disque", "Justificatif du virement d'acompte"];

export function ComptaBoard() {
  const [prepared, setPrepared] = useState(false);
  return (
    <div className="grid gap-4">
      <Card>
        <p className="text-sm text-muted">Dossier du mois</p>
        <h2 className="mt-1 text-3xl font-semibold tracking-tight">Décembre 2026</h2>
        <p className="mt-3 text-sm leading-6 text-muted">
          Pour une société, ce dossier prépare le travail de l&apos;expert-comptable. Un auto-entrepreneur n&apos;en a en général pas besoin.
        </p>
      </Card>
      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <h2 className="text-xl font-semibold tracking-tight">Pièces prêtes</h2>
          <ul className="mt-3 grid gap-2 text-sm">
            {READY.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </Card>
        <Card>
          <h2 className="text-xl font-semibold tracking-tight">Pièces manquantes</h2>
          <ul className="mt-3 grid gap-2 text-sm">
            {MISSING.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </Card>
      </div>
      <Card>
        <h2 className="text-xl font-semibold tracking-tight">Rapprochement</h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          L&apos;agent a repéré un péage sur le relevé. Le ticket n&apos;était pas dans le relevé : il est arrivé en photo, puis a été rapproché. Le mouvement et le justificatif sont prêts à vérifier.
        </p>
        <dl className="mt-4 grid gap-2 text-sm">
          <div className="flex justify-between gap-3 border-b border-line py-2">
            <dt>Péage A10</dt>
            <dd>12,40 €</dd>
          </div>
          <div className="flex justify-between gap-3 py-2">
            <dt>Ticket photo</dt>
            <dd>Rapproché</dd>
          </div>
        </dl>
      </Card>
      <Card>
        {prepared ? (
          <p className="text-sm">Envoi préparé. Rien n&apos;a été transmis au comptable.</p>
        ) : (
          <Button type="button" onClick={() => setPrepared(true)}>
            Préparer l&apos;envoi au comptable
          </Button>
        )}
      </Card>
    </div>
  );
}
