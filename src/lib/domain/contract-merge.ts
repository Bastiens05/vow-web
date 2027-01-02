export const DEFAULT_CONTRACT_BODY = `Contrat de prestation

Entre {{prestataire}}, ci-après « le prestataire »,
et {{couple}}, ci-après « le couple ».

Date du mariage : {{date}}
Lieu : {{lieu}}

Prestations retenues
{{prestations}}

Montant total : {{montant}}
Acompte : {{acompte}}
Solde : {{solde}}

Le couple reconnaît avoir pris connaissance du devis accepté et des conditions générales du prestataire.
La signature électronique dans Ringlink vaut acceptation du présent contrat.

Annulation
{{annulation}}

Rétractation
{{retractation}}`;

export type ContractMergeFields = {
  couple: string;
  date: string;
  lieu: string;
  prestations: string;
  montant: string;
  acompte: string;
  solde: string;
  prestataire: string;
  devis: string;
  annulation: string;
  retractation: string;
};

export function mergeContractTemplate(template: string, fields: ContractMergeFields): string {
  return template
    .replaceAll("{{couple}}", fields.couple)
    .replaceAll("{{date}}", fields.date)
    .replaceAll("{{lieu}}", fields.lieu)
    .replaceAll("{{prestations}}", fields.prestations)
    .replaceAll("{{montant}}", fields.montant)
    .replaceAll("{{acompte}}", fields.acompte)
    .replaceAll("{{solde}}", fields.solde)
    .replaceAll("{{prestataire}}", fields.prestataire)
    .replaceAll("{{devis}}", fields.devis)
    .replaceAll("{{annulation}}", fields.annulation)
    .replaceAll("{{retractation}}", fields.retractation);
}

export function formatPrestations(
  lines: readonly {
    title: string;
    quantity: number;
    unitPriceLabel: string;
    lineTotalLabel: string;
    discountLabel?: string;
    selected: boolean;
    optional: boolean;
  }[],
): string {
  const kept = lines.filter((line) => !line.optional || line.selected);
  if (kept.length === 0) return "Prestations du devis accepté.";
  return kept
    .map((line) => {
      const discount = line.discountLabel ? `\n  ${line.discountLabel}` : "";
      return `- ${line.title} · ${line.quantity} × ${line.unitPriceLabel}${discount}\n  Total de ligne : ${line.lineTotalLabel}`;
    })
    .join("\n");
}
