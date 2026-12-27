"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { ActivityProfile } from "@/lib/domain/activity-profile";
import { legalStatusLabel } from "@/lib/domain/activity-profile";

const READY = ["Facture Léa & Hugo", "Relevé du compte professionnel", "Ticket de péage rapproché"];
const MISSING = ["Facture d'achat du disque", "Justificatif du virement d'acompte"];
const USUAL = [
  "Relevés de tous les comptes professionnels, et la caisse s'il y a des espèces",
  "Factures de vente et avoirs",
  "Factures d'achat, frais et notes de frais avec justificatifs",
  "Justificatifs de paiement",
  "Paie s'il y a des salariés",
  "Nouveaux contrats, emprunts, crédits-bails et achats de matériel",
  "Explication des opérations inhabituelles",
];

export function ComptaBoard({ profile }: { profile: ActivityProfile | null }) {
  const [prepared, setPrepared] = useState(false);
  const societe = profile?.legalStatus === "societe";
  const accountant = Boolean(profile?.hasAccountant);

  return (
    <div className="grid gap-4">
      <Card>
        <p className="text-sm text-muted">Dossier du mois</p>
        <h2 className="mt-1 text-3xl font-semibold tracking-tight">Décembre 2026</h2>
        <p className="mt-3 text-sm leading-6 text-muted">
          {profile
            ? `${legalStatusLabel(profile.legalStatus)}. ${
                societe || accountant
                  ? "Ce dossier prépare le travail de l'expert-comptable, sans le remplacer. La liste exacte dépend de la lettre de mission."
                  : "Un auto-entrepreneur n'a en général pas d'expert-comptable. Les pièces restent utiles pour le suivi."
              }`
            : "Le statut et l'expert-comptable changent ce dossier. Indiquez-les avant de préparer l'envoi."}
        </p>
        {profile ? (
          <p className="mt-2 text-sm text-muted">
            Franchise de TVA : {profile.vatFranchise ? "oui" : "non"}. Expert-comptable : {profile.hasAccountant ? "oui" : "non"}.
          </p>
        ) : null}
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
        <h2 className="text-xl font-semibold tracking-tight">Pièces souvent attendues</h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          Il n&apos;existe pas de liste légale unique. Ces pièces sont habituelles, à confirmer selon votre situation.
        </p>
        <ul className="mt-3 grid gap-2 text-sm">
          {USUAL.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </Card>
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
