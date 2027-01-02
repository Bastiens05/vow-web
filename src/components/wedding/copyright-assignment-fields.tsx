"use client";

import { useMemo, useState } from "react";
import {
  ASSIGNMENT_SUPPORTS,
  USAGE_LABELS,
  assignmentClause,
  defaultAssignment,
  type AssignmentUsage,
} from "@/lib/domain/copyright-assignment";

export function CopyrightAssignmentFields({
  authorName,
  companyName,
  beneficiary,
  vatExempt,
  vatNumber,
  weddingLabel,
}: {
  authorName: string;
  companyName: string;
  beneficiary: string;
  vatExempt: boolean;
  vatNumber: string;
  weddingLabel: string;
}) {
  const [enabled, setEnabled] = useState(false);
  const [usage, setUsage] = useState<AssignmentUsage>("private");
  const defaults = useMemo(
    () => defaultAssignment({ usage, authorName, companyName, beneficiary, vatExempt, vatNumber }),
    [usage, authorName, companyName, beneficiary, vatExempt, vatNumber],
  );
  const preview = assignmentClause(
    {
      ...defaults,
      authorConfirmed: true,
      imageRightsOk: true,
      cessionConfirmed: true,
    },
    weddingLabel,
  );

  return (
    <fieldset className="grid gap-3 rounded-2xl border border-line p-4">
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" name="assignment_add" checked={enabled} onChange={(event) => setEnabled(event.target.checked)} />
        <span>Ajouter une cession de droits d&apos;auteur. Décochez pour conserver la licence privée du contrat existant. L&apos;usage privé reste inclus gratuitement ; seules les extensions sont facturées.</span>
      </label>
      {enabled ? (
        <div className="grid gap-3" key={usage}>
          <label className="grid gap-1 text-sm">
            Modèle d&apos;usage
            <select name="assignment_usage" value={usage} onChange={(event) => setUsage(event.target.value as AssignmentUsage)}>
              {Object.entries(USAGE_LABELS).map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <p className="text-sm text-muted">
            Auteur : {authorName} · Entreprise : {companyName} · Bénéficiaire : {beneficiary}
          </p>
          <input type="hidden" name="assignment_beneficiary" value={beneficiary} />
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" name="assignment_author" required={enabled} />
            Je suis l&apos;auteur des photos ou je détiens les droits nécessaires pour consentir cette cession.
          </label>
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" name="assignment_second" />
            Un second photographe a pris certaines photos
          </label>
          <input name="assignment_second_names" placeholder="Nom(s) du second photographe" />
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" name="assignment_second_ok" />
            Un accord écrit permet de transmettre ses droits
          </label>
          <label className="grid gap-1 text-sm">
            Œuvres concernées
            <select name="assignment_works" defaultValue="all_delivered">
              <option value="all_delivered">Toutes les photos retouchées livrées</option>
              <option value="selection">Une sélection</option>
            </select>
          </label>
          <input name="assignment_gallery" placeholder="Référence de galerie" />
          <input name="assignment_files" placeholder="Numéros de fichiers" />
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" name="assignment_raw" defaultChecked />
            Fichiers bruts exclus
          </label>
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" name="assignment_reproduction" defaultChecked />
            Droit de reproduction
          </label>
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" name="assignment_representation" defaultChecked />
            Droit de représentation
          </label>
          <div className="grid gap-1 text-sm">
            Supports
            {ASSIGNMENT_SUPPORTS.map((support) => (
              <label key={support} className="flex items-center gap-2">
                <input type="checkbox" name="assignment_support" value={support} defaultChecked={defaults.supports.includes(support)} />
                {support}
              </label>
            ))}
          </div>
          <label className="grid gap-1 text-sm">
            Destination
            <textarea name="assignment_destination" defaultValue={defaults.destination} rows={3} />
          </label>
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" name="assignment_exclusive" />
            Cession exclusive
          </label>
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" name="assignment_exclusive_ok" />
            Je confirme le caractère exclusif
          </label>
          <label className="grid gap-1 text-sm">
            Durée
            <select name="assignment_duration_kind" defaultValue={defaults.durationKind}>
              <option value="legal">Durée légale de protection</option>
              <option value="years">Nombre d&apos;années</option>
              <option value="months">Nombre de mois</option>
              <option value="fixed">Dates fixes</option>
            </select>
          </label>
          <input name="assignment_duration_value" type="number" min={0} defaultValue={defaults.durationValue} />
          <select name="assignment_duration_start" defaultValue="delivery">
            <option value="delivery">À compter de la livraison</option>
            <option value="date">À compter d&apos;une date</option>
          </select>
          <input name="assignment_duration_from" type="date" />
          <input name="assignment_duration_to" type="date" />
          <label className="grid gap-1 text-sm">
            Territoire
            <select name="assignment_territory" defaultValue={defaults.territory}>
              <option value="france">France</option>
              <option value="world">Monde entier</option>
              <option value="custom">Pays à préciser</option>
            </select>
          </label>
          <input name="assignment_territory_detail" placeholder="Pays" />
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" name="assignment_paid_ads" />
            Publicité payante autorisée
          </label>
          <input name="assignment_paid_ads_limit" placeholder="Limites de la publicité payante" />
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" name="assignment_transfer" />
            Transfert à des tiers autorisé
          </label>
          <input name="assignment_transfer_limit" placeholder="Limites du transfert" />
          <label className="grid gap-1 text-sm">
            Prix
            <select name="assignment_price_mode" defaultValue={defaults.priceMode}>
              <option value="included">Incluse dans le prix du reportage</option>
              <option value="separate">Prix séparé</option>
            </select>
          </label>
          <input name="assignment_amount" inputMode="decimal" defaultValue={defaults.amountCents ? String(defaults.amountCents / 100) : ""} placeholder="Montant HT (€)" />
          <label className="grid gap-1 text-sm">
            Prise d&apos;effet
            <select name="assignment_effect" defaultValue={defaults.effect}>
              <option value="delivery">À la livraison</option>
              <option value="delivery_and_paid">À la livraison et après paiement intégral</option>
            </select>
          </label>
          <input name="assignment_adaptations" defaultValue={defaults.technicalAdaptations} placeholder="Adaptations techniques autorisées" />
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" name="assignment_image" />
            J&apos;ai recueilli les autorisations de droit à l&apos;image nécessaires
          </label>
          {vatExempt ? (
            <p className="text-sm">TVA non applicable, article L.233-3 du CIBS. Aucun taux n&apos;est affiché.</p>
          ) : (
            <>
              <label className="flex items-start gap-2 text-sm">
                <input type="checkbox" name="assignment_cession" />
                Je confirme que cette ligne est une cession de droits sur des photos originales (TVA 10 %, sous réserve d&apos;avis comptable).
              </label>
              <select name="assignment_vat_rate" defaultValue="10">
                <option value="10">TVA 10 %</option>
                <option value="20">TVA 20 %</option>
              </select>
              {vatNumber ? <p className="text-sm">N° TVA : {vatNumber}</p> : null}
            </>
          )}
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" name="assignment_foreign" />
            Client établi hors de France métropolitaine — vérification manuelle
          </label>
          <p className="text-sm text-muted">Le photographe reste responsable de ses devis et factures. Ringlink fournit un modèle d&apos;aide.</p>
          <pre className="whitespace-pre-wrap text-sm leading-6">{preview}</pre>
        </div>
      ) : null}
    </fieldset>
  );
}
