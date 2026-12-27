"use client";

import { URSSAF_RATES_2026, type UrssafNature } from "@/lib/domain/urssaf";
import type { LegalStatus } from "@/lib/domain/activity-profile";

export function ActivityFields({
  legalStatus,
  urssafNature,
  vatFranchise,
  hasAccountant,
  onLegalStatus,
  onUrssafNature,
  onVatFranchise,
  onHasAccountant,
}: {
  legalStatus: LegalStatus | "";
  urssafNature: UrssafNature | "";
  vatFranchise: "oui" | "non" | "";
  hasAccountant: "oui" | "non" | "";
  onLegalStatus: (value: LegalStatus) => void;
  onUrssafNature: (value: UrssafNature) => void;
  onVatFranchise: (value: "oui" | "non") => void;
  onHasAccountant: (value: "oui" | "non") => void;
}) {
  return (
    <div className="grid gap-4">
      <fieldset className="grid gap-2">
        <legend className="text-sm">Statut</legend>
        <p className="text-xs text-muted">Auto-entreprise ou société. Ces réponses changent les règles.</p>
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["auto_entreprise", "Auto-entreprise"],
              ["societe", "Société"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              className={legalStatus === value ? "auth-chip auth-chip-on" : "auth-chip"}
              onClick={() => onLegalStatus(value)}
            >
              {label}
            </button>
          ))}
        </div>
        <input type="hidden" name="legal_status" value={legalStatus} />
      </fieldset>
      <fieldset className="grid gap-2">
        <legend className="text-sm">Catégorie de cotisations</legend>
        <p className="text-xs text-muted">Le taux dépend de la nature de l&apos;activité, pas seulement du métier.</p>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(URSSAF_RATES_2026) as UrssafNature[]).map((value) => (
            <button
              key={value}
              type="button"
              className={urssafNature === value ? "auth-chip auth-chip-on" : "auth-chip"}
              onClick={() => onUrssafNature(value)}
            >
              {URSSAF_RATES_2026[value].label}
            </button>
          ))}
        </div>
        <input type="hidden" name="urssaf_nature" value={urssafNature} />
      </fieldset>
      <fieldset className="grid gap-2">
        <legend className="text-sm">Franchise de TVA</legend>
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["oui", "Oui"],
              ["non", "Non"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              className={vatFranchise === value ? "auth-chip auth-chip-on" : "auth-chip"}
              onClick={() => onVatFranchise(value)}
            >
              {label}
            </button>
          ))}
        </div>
        <input type="hidden" name="vat_franchise" value={vatFranchise} />
      </fieldset>
      <fieldset className="grid gap-2">
        <legend className="text-sm">Expert-comptable</legend>
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["oui", "Oui"],
              ["non", "Non"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              className={hasAccountant === value ? "auth-chip auth-chip-on" : "auth-chip"}
              onClick={() => onHasAccountant(value)}
            >
              {label}
            </button>
          ))}
        </div>
        <input type="hidden" name="has_accountant" value={hasAccountant} />
      </fieldset>
    </div>
  );
}
