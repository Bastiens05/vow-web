"use client";

import { type FormEvent } from "react";

export type VatRegime = "micro" | "tva";
export type BillKind = "facture" | "avoir";
export type BillStatus = "brouillon" | "émise";
export type OperationNature = "Prestation de services" | "Livraison de biens" | "Mixte";

export type BillLine = {
  id: string;
  label: string;
  qty: number;
  unitHtCents: number;
};

export type Bill = {
  kind: BillKind;
  number: string;
  status: BillStatus;
  regime: VatRegime;
  clientSiren: string;
  nature: OperationNature;
  vatOnDebit: boolean;
  issuedOn: string;
  dueOn: string;
  lines: BillLine[];
  depositCents: number;
  reference?: string;
};

export const QUOTE_LINES: BillLine[] = [
  { id: "reportage", label: "Reportage de la journée", qty: 1, unitHtCents: 220_000 },
  { id: "seance", label: "Séance engagement", qty: 1, unitHtCents: 40_000 },
  { id: "album", label: "Album photo 30×30", qty: 1, unitHtCents: 40_000 },
];

export const DEPOSIT_CENTS = 120_000;
const VAT_RATE = 0.2;

export const SELLER = {
  name: "Bastien Sellier",
  trade: "Photographe",
  address: "12 rue des Capucins",
  city: "33000 Bordeaux",
  siren: "848 265 721",
};

export const BUYER = {
  name: "Léa Morel et Hugo Bernard",
  address: "18 rue Sainte-Catherine",
  city: "33000 Bordeaux",
};

export function euros(cents: number) {
  return new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(cents / 100);
}

export function billTotals(bill: Bill) {
  const ht = bill.lines.reduce((sum, line) => sum + Math.round(line.qty * line.unitHtCents), 0);
  const vat = bill.regime === "tva" ? Math.round(ht * VAT_RATE) : 0;
  const ttc = ht + vat;
  const due = Math.max(0, ttc - bill.depositCents);
  return { ht, vat, ttc, due };
}

export function draftInvoice(): Bill {
  return {
    kind: "facture",
    number: "FA-2027-0001",
    status: "brouillon",
    regime: "micro",
    clientSiren: "",
    nature: "Prestation de services",
    vatOnDebit: false,
    issuedOn: "16 décembre 2026",
    dueOn: "24 avril 2027",
    lines: QUOTE_LINES.map((line) => ({ ...line })),
    depositCents: DEPOSIT_CENTS,
  };
}

export function draftCredit(invoice: Bill): Bill {
  return {
    ...invoice,
    kind: "avoir",
    number: "AV-2027-0001",
    status: "brouillon",
    reference: invoice.number,
    lines: invoice.lines.map((line) => ({ ...line })),
    issuedOn: "16 décembre 2026",
  };
}

export function InvoiceEditor({
  bill,
  onChange,
  onIssue,
  onCredit,
  onPreview,
  onBack,
}: {
  bill: Bill;
  onChange: (next: Bill) => void;
  onIssue: () => void;
  onCredit?: () => void;
  onPreview: () => void;
  onBack: () => void;
}) {
  const locked = bill.status === "émise";
  const totals = billTotals(bill);
  const title = bill.kind === "avoir" ? "Avoir" : "Facture";

  function patch(partial: Partial<Bill>) {
    if (locked) return;
    onChange({ ...bill, ...partial });
  }

  function patchLine(id: string, partial: Partial<BillLine>) {
    if (locked) return;
    onChange({
      ...bill,
      lines: bill.lines.map((line) => (line.id === id ? { ...line, ...partial } : line)),
    });
  }

  function issue(event: FormEvent) {
    event.preventDefault();
    if (locked) return;
    onIssue();
  }

  return (
    <div className="photo-invoice-screen" data-screen={bill.status === "émise" ? `${bill.kind}-émise` : `${bill.kind}-brouillon`}>
      <button type="button" className="photo-maquette-back" onClick={onBack}>Retour à {bill.kind === "avoir" ? "la facture" : "la fiche"}</button>
      <p className="photo-maquette-kicker">{bill.kind === "avoir" ? `Réf. ${bill.reference}` : "Devis accepté"}</p>
      <h1>{title} {bill.number}</h1>
      <p className={locked ? "photo-invoice-lock" : "photo-maquette-lead"}>
        {locked
          ? "Émise. Cette pièce ne peut plus être modifiée ni supprimée."
          : "Brouillon. Les montants viennent du devis accepté, acompte déjà versé inclus."}
      </p>
      <form className="photo-maquette-form" onSubmit={issue} noValidate>
        <fieldset className="photo-invoice-regime" disabled={locked}>
          <legend>Régime</legend>
          <label><input type="radio" name="regime" checked={bill.regime === "micro"} onChange={() => patch({ regime: "micro", vatOnDebit: false })} /> Micro-entreprise (TVA non applicable)</label>
          <label><input type="radio" name="regime" checked={bill.regime === "tva"} onChange={() => patch({ regime: "tva" })} /> Assujetti à la TVA</label>
        </fieldset>
        <label>SIREN du client, s'il est professionnel
          <input value={bill.clientSiren} disabled={locked} onChange={(event) => patch({ clientSiren: event.target.value })} placeholder="Vide pour un couple" autoComplete="off" inputMode="numeric" />
        </label>
        <label>Nature de l'opération
          <select value={bill.nature} disabled={locked} onChange={(event) => patch({ nature: event.target.value as OperationNature })}>
            <option>Prestation de services</option>
            <option>Livraison de biens</option>
            <option>Mixte</option>
          </select>
        </label>
        <label className="photo-invoice-check">
          <input type="checkbox" checked={bill.vatOnDebit} disabled={locked || bill.regime === "micro"} onChange={(event) => patch({ vatOnDebit: event.target.checked })} />
          Option pour le paiement de la TVA d'après les débits
        </label>
        <div className="photo-invoice-lines-edit">
          {bill.lines.map((line) => (
            <label key={line.id}>{line.label}
              <span className="photo-invoice-line-fields">
                <input aria-label={`Quantité ${line.label}`} inputMode="decimal" disabled={locked} value={String(line.qty)} onChange={(event) => patchLine(line.id, { qty: Number(event.target.value.replace(",", ".")) || 0 })} />
                <input aria-label={`Prix HT ${line.label}`} inputMode="decimal" disabled={locked} value={(line.unitHtCents / 100).toFixed(2).replace(".", ",")} onChange={(event) => {
                  const value = Number(event.target.value.replace(/\s/g, "").replace(",", "."));
                  patchLine(line.id, { unitHtCents: Number.isFinite(value) ? Math.round(value * 100) : 0 });
                }} />
              </span>
            </label>
          ))}
        </div>
        <Totals bill={bill} totals={totals} />
        <p className="photo-invoice-soon">Envoi via plateforme agréée (Qonto) : bientôt</p>
        <div className="photo-invoice-actions">
          <button type="button" className="photo-maquette-open" onClick={onPreview}>Aperçu PDF</button>
          {locked ? null : <button type="submit">{bill.kind === "avoir" ? "Émettre l'avoir" : "Émettre la facture"}</button>}
          {locked && bill.kind === "facture" && onCredit ? <button type="button" onClick={onCredit}>Créer un avoir</button> : null}
        </div>
      </form>
    </div>
  );
}

export function InvoicePreview({ bill, onBack }: { bill: Bill; onBack: () => void }) {
  return (
    <div className="photo-invoice-screen" data-screen={bill.regime === "tva" ? "pdf-tva" : "pdf-micro"}>
      <div className="photo-invoice-actions">
        <button type="button" className="photo-maquette-back" onClick={onBack}>{bill.status === "émise" ? "Retour à la pièce" : "Retour au brouillon"}</button>
        <button type="button" className="photo-maquette-invite" onClick={() => window.print()}>Imprimer ou enregistrer en PDF</button>
      </div>
      <InvoicePaper bill={bill} />
      <p className="photo-invoice-soon">Envoi via plateforme agréée (Qonto) : bientôt</p>
    </div>
  );
}

function Totals({ bill, totals }: { bill: Bill; totals: ReturnType<typeof billTotals> }) {
  return (
    <ul className="photo-maquette-money">
      <li><span>Total HT</span><strong>{euros(totals.ht)}</strong></li>
      {bill.regime === "tva" ? <li><span>TVA 20 %</span><strong>{euros(totals.vat)}</strong></li> : null}
      <li><span>Total TTC</span><strong>{euros(totals.ttc)}</strong></li>
      <li><span>Acompte déjà versé</span><strong>{euros(bill.depositCents)}</strong></li>
      <li className="is-balance"><strong>Reste à payer : {euros(totals.due)}</strong></li>
    </ul>
  );
}

export function InvoicePaper({ bill }: { bill: Bill }) {
  const totals = billTotals(bill);
  const heading = bill.kind === "avoir" ? "Avoir" : "Facture";
  return (
    <article className="photo-invoice-paper">
      <header>
        <div>
          <p className="photo-invoice-seller">{SELLER.name}</p>
          <p>{SELLER.trade}</p>
          <p>{SELLER.address}</p>
          <p>{SELLER.city}</p>
          <p>SIREN {SELLER.siren}</p>
        </div>
        <div>
          <p className="photo-invoice-doc">{heading} {bill.number}</p>
          <p>Date : {bill.issuedOn}</p>
          <p>Échéance : {bill.dueOn}</p>
          {bill.reference ? <p>En référence à la facture {bill.reference}</p> : null}
          <p>{bill.status === "émise" ? "Émise" : "Brouillon"}</p>
        </div>
      </header>
      <section>
        <h2>Client</h2>
        <p>{BUYER.name}</p>
        <p>{BUYER.address}</p>
        <p>{BUYER.city}</p>
        <p>SIREN client : {bill.clientSiren.trim() || "non renseigné (particuliers)"}</p>
      </section>
      <table className="photo-invoice-table">
        <thead>
          <tr>
            <th>Désignation</th>
            <th>Qté</th>
            <th>Prix HT</th>
            <th>Montant HT</th>
          </tr>
        </thead>
        <tbody>
          {bill.lines.map((line) => (
            <tr key={line.id}>
              <td>{line.label}</td>
              <td>{line.qty}</td>
              <td>{euros(line.unitHtCents)}</td>
              <td>{euros(Math.round(line.qty * line.unitHtCents))}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <ul className="photo-invoice-sums">
        <li><span>Total HT</span><strong>{euros(totals.ht)}</strong></li>
        {bill.regime === "tva" ? <li><span>TVA 20 %</span><strong>{euros(totals.vat)}</strong></li> : <li><span>TVA</span><strong>Non applicable</strong></li>}
        <li><span>Total TTC</span><strong>{euros(totals.ttc)}</strong></li>
        <li><span>Acompte déjà versé</span><strong>{euros(bill.depositCents)}</strong></li>
        <li><span>Reste à payer</span><strong>{euros(totals.due)}</strong></li>
      </ul>
      <footer>
        {bill.regime === "micro" ? <p>TVA non applicable, art. 293 B du CGI.</p> : null}
        {bill.regime === "tva" && bill.vatOnDebit ? <p>Option pour le paiement de la TVA d'après les débits.</p> : null}
        <p>Nature de l'opération : {bill.nature}.</p>
        <p>Échéance : {bill.dueOn}. En cas de retard de paiement, pénalités au taux de trois fois l'intérêt légal.</p>
        <p>Indemnité forfaitaire pour frais de recouvrement : 40 €.</p>
      </footer>
    </article>
  );
}
