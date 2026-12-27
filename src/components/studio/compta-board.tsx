"use client";

import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { ActivityProfile } from "@/lib/domain/activity-profile";
import { legalStatusLabel } from "@/lib/domain/activity-profile";
import {
  missingPieces,
  prepareAccountantSend,
  readyPieces,
  scenarioReached,
  ticketSourceLabel,
} from "@/lib/domain/agent-work";
import { usePreviewWork } from "@/components/studio/preview-work";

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
  const [work, update] = usePreviewWork();
  const societe = profile?.legalStatus === "societe";
  const accountant = Boolean(profile?.hasAccountant);
  const ready = readyPieces(work);
  const missing = missingPieces(work);
  const canPrepare = work.scenario === "validated" || work.scenario === "prepared";

  return (
    <div className="grid gap-4">
      <Card>
        <p className="text-sm text-muted">Dossier du mois</p>
        <h2 className="mt-1 text-4xl font-semibold tracking-tight">Décembre 2026</h2>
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
          <p className="text-sm text-muted">Prêt</p>
          <h2 className="mt-1 text-3xl font-semibold tracking-tight">{ready.length}</h2>
          {ready.length === 0 ? (
            <p className="mt-4 text-sm leading-6 text-muted">Aucune pièce prête pour ce compte.</p>
          ) : (
            <ul className="mt-4 grid gap-2 text-sm">
              {ready.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
        </Card>
        <Card>
          <p className="text-sm text-muted">Manquant</p>
          <h2 className="mt-1 text-3xl font-semibold tracking-tight">{missing.length}</h2>
          {missing.length === 0 ? (
            <p className="mt-4 text-sm leading-6 text-muted">Aucune pièce manquante pour ce compte.</p>
          ) : (
            <ul className="mt-4 grid gap-2 text-sm">
              {missing.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
        </Card>
      </div>
      <Card>
        <h2 className="text-xl font-semibold tracking-tight">Rapprochement</h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          Chaque mouvement bancaire doit retrouver un justificatif. L&apos;agent saisit, vous validez.
        </p>
        {!scenarioReached(work.scenario, "consulted") ? (
          <div className="mt-4 grid gap-3">
            <p className="text-sm leading-6 text-muted">Le compte n&apos;a pas encore été consulté dans cette preview.</p>
            <ButtonLink href="/agent">Ouvrir le suivi de l&apos;agent</ButtonLink>
          </div>
        ) : (
          <dl className="mt-4 grid gap-2 text-sm">
            <div className="flex justify-between gap-3 border-b border-line py-2">
              <dt>Péage A10</dt>
              <dd>12,40 €</dd>
            </div>
            <div className="flex justify-between gap-3 border-b border-line py-2">
              <dt>Ticket</dt>
              <dd>
                {scenarioReached(work.scenario, "ticket")
                  ? work.ticketSource
                    ? ticketSourceLabel(work.ticketSource)
                    : "Reçu"
                  : "Absent du relevé"}
              </dd>
            </div>
            <div className="flex justify-between gap-3 py-2">
              <dt>État</dt>
              <dd>{scenarioReached(work.scenario, "validated") ? "Rapproché et validé" : "À terminer avec l'agent"}</dd>
            </div>
          </dl>
        )}
      </Card>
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
        {work.scenario === "prepared" ? (
          <p className="text-sm">Envoi préparé. Rien n&apos;a été transmis au comptable.</p>
        ) : (
          <div className="grid gap-3">
            {!canPrepare ? (
              <p className="text-sm leading-6 text-muted">
                Terminez le rapprochement du péage, puis préparez l&apos;envoi. Rien ne part sans votre validation.
              </p>
            ) : null}
            <Button type="button" disabled={!canPrepare} onClick={() => update(prepareAccountantSend(work))}>
              Préparer l&apos;envoi au comptable
            </Button>
          </div>
        )}
      </Card>
    </div>
  );
}
