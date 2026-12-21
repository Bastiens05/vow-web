"use client";

import { useMemo, useState } from "react";
import {
  createLegalCreditNote,
  createLegalInvoice,
  issueLegalInvoice,
  saveBillingIdentity,
  updateLegalInvoice,
} from "@/server/actions/billing-documents";
import type { BillingIdentity, BillingDocumentRow } from "@/server/billing-documents";
import {
  billingTotals,
  documentStatusLabel,
  frenchDueDate,
  OPERATION_NATURES,
  regimeLabel,
  signedCents,
  sirenError,
  type OperationNature,
} from "@/lib/domain/legal-billing";
import { creditNoteLabel, invoiceHasCreditNote } from "@/lib/domain/billing-credit";
import { formatEuros } from "@/lib/domain/money";

type QuoteOption = {
  id: string;
  title: string;
  status: string;
  amountCents: number;
};

export function BillingDesk({
  weddingId,
  quotes,
  ready,
  reason,
  documents,
  canWrite,
  kindFilter,
}: {
  weddingId: string;
  quotes: QuoteOption[];
  ready: boolean;
  reason: string;
  documents: BillingDocumentRow[];
  canWrite: boolean;
  kindFilter?: "invoice" | "credit_note";
}) {
  const visible = kindFilter ? documents.filter((document) => document.kind === kindFilter) : documents;
  const [message, setMessage] = useState<string | null>(ready ? null : reason);
  const [pending, setPending] = useState(false);
  const [openId, setOpenId] = useState<string | null>(visible.find((document) => document.status === "draft")?.id ?? visible[0]?.id ?? null);
  const open = visible.find((document) => document.id === openId) ?? null;
  const invoiceByQuote = useMemo(() => new Set(documents.filter((document) => document.kind === "invoice").map((document) => document.quote_id)), [documents]);

  async function create(quoteId: string, form: HTMLFormElement) {
    setPending(true);
    const data = new FormData(form);
    data.set("wedding_id", weddingId);
    data.set("quote_id", quoteId);
    const result = await createLegalInvoice(data);
    setMessage(result.error ?? "Brouillon de facture préparé.");
    if (result.id) setOpenId(result.id);
    setPending(false);
  }

  return (
    <section className="grid gap-6">
      <div className="rounded-3xl border border-line bg-paper p-5 text-ink">
        <h2 className="text-3xl font-semibold tracking-tight">Factures et avoirs</h2>
        <p className="mt-2 text-sm leading-6 text-muted">Numérotation continue FA- puis AV-. Une pièce émise ne peut plus être modifiée. Aucun encaissement ne passe par Ringlink.</p>
      </div>

      {canWrite && kindFilter !== "credit_note"
        ? quotes.filter((quote) => quote.status !== "invoiced" && !invoiceByQuote.has(quote.id)).map((quote) => {
            const accepted = quote.status === "accepted";
            const already = false;
            return (
              <form
                key={quote.id}
                className="grid gap-3 rounded-3xl border border-line bg-paper p-5"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (!accepted || already || !ready) return;
                  void create(quote.id, event.currentTarget);
                }}
              >
                <h3 className="text-xl font-semibold">Créer la facture · {quote.title}</h3>
                <p className="text-sm text-muted">{formatEuros(quote.amountCents)}</p>
                {!accepted ? (
                  <p className="text-sm leading-6">La facture reste bloquée tant que le devis n&apos;est pas accepté par le couple.</p>
                ) : null}
                {already ? <p className="text-sm leading-6">Une facture existe déjà pour ce devis.</p> : null}
                <fieldset className="grid gap-2 text-sm" disabled={!accepted || already || !ready || pending}>
                  <legend>Régime</legend>
                  <label className="flex items-center gap-2"><input type="radio" name="vat_regime" value="micro" defaultChecked /> Micro-entreprise (TVA non applicable)</label>
                  <label className="flex items-center gap-2"><input type="radio" name="vat_regime" value="standard" /> Assujetti à la TVA</label>
                </fieldset>
                <label className="grid gap-1 text-sm">
                  SIREN du client, s&apos;il est professionnel
                  <input name="client_siren" inputMode="numeric" placeholder="Vide pour un couple" className="min-h-11 rounded-xl border border-line bg-transparent px-3" disabled={!accepted || already || !ready} />
                </label>
                <label className="grid gap-1 text-sm">
                  Nature de l&apos;opération
                  <select name="operation_nature" defaultValue="Prestation de services" className="min-h-11 rounded-xl border border-line bg-transparent px-3" disabled={!accepted || already || !ready}>
                    {OPERATION_NATURES.map((nature) => (
                      <option key={nature}>{nature}</option>
                    ))}
                  </select>
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" name="vat_on_debit" value="1" disabled={!accepted || already || !ready} />
                  Option pour le paiement de la TVA d&apos;après les débits
                </label>
                <button
                  type="submit"
                  className="inline-flex min-h-12 items-center justify-center rounded-full bg-ink px-4 text-ivory disabled:opacity-40"
                  disabled={!accepted || already || !ready || pending}
                >
                  Créer la facture
                </button>
              </form>
            );
          })
        : null}

      {visible.length ? (
        <div className="grid gap-3">
          <ul className="grid gap-2">
            {visible.map((document) => (
              <li key={document.id}>
                <button
                  type="button"
                  className={`w-full rounded-2xl border px-4 py-3 text-left ${openId === document.id ? "border-[#c6a15b]" : "border-line"}`}
                  onClick={() => setOpenId(document.id)}
                >
                  {document.number_label ?? "Brouillon"} · {document.kind === "credit_note" ? "Avoir" : "Facture"} · {documentStatusLabel(document.kind, document.status)}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {open ? (
        <DocumentCard
          weddingId={weddingId}
          document={open}
          sourceLabel={documents.find((document) => document.id === open.source_id)?.number_label ?? null}
          creditLabel={creditNoteLabel(documents, open.id)}
          hasCredit={invoiceHasCreditNote(documents, open.id)}
          canWrite={canWrite}
          pending={pending}
          onPending={setPending}
          onMessage={setMessage}
        />
      ) : null}
      {message ? <p className="text-sm text-[#ffd7a8]" role="status">{message}</p> : null}
    </section>
  );
}

function DocumentCard({
  weddingId,
  document,
  sourceLabel,
  creditLabel,
  hasCredit,
  canWrite,
  pending,
  onPending,
  onMessage,
}: {
  weddingId: string;
  document: BillingDocumentRow;
  sourceLabel: string | null;
  creditLabel: string | null;
  hasCredit: boolean;
  canWrite: boolean;
  pending: boolean;
  onPending: (value: boolean) => void;
  onMessage: (value: string | null) => void;
}) {
  const locked = document.status === "issued" || document.kind === "credit_note" || !canWrite;
  const credit = document.kind === "credit_note";
  const totals = billingTotals({
    lines: document.lines,
    vatRegime: document.vat_regime,
    depositCents: document.deposit_cents,
    kind: document.kind,
  });
  const [siren, setSiren] = useState(document.client_siren);
  const sirenProblem = sirenError(siren);

  async function save(form: HTMLFormElement, issue: boolean) {
    onPending(true);
    const data = new FormData(form);
    data.set("id", document.id);
    data.set("wedding_id", weddingId);
    const result = issue ? await issueLegalInvoice(data) : await updateLegalInvoice(data);
    onMessage(result.error ?? (issue ? "Facture émise. La pièce est verrouillée." : "Brouillon enregistré."));
    onPending(false);
  }

  async function creditNote() {
    onPending(true);
    const data = new FormData();
    data.set("id", document.id);
    data.set("wedding_id", weddingId);
    const result = await createLegalCreditNote(data);
    onMessage(result.error ?? "Avoir émis.");
    onPending(false);
  }

  return (
    <form
      className="grid gap-4 rounded-3xl border border-line bg-paper p-5"
      onSubmit={(event) => {
        event.preventDefault();
        if (locked || sirenProblem) return;
        void save(event.currentTarget, false);
      }}
    >
      <p className="text-xs text-muted">{document.number_label ?? "Brouillon"}</p>
      <h3 className="font-serif text-3xl">{credit ? "Avoir" : "Facture"}</h3>
      <p className="text-sm leading-6">
        {documentStatusLabel(document.kind, document.status)}
        {locked ? ". Cette pièce reprend les éléments figés et ne peut plus être modifiée." : ". Les montants viennent du devis accepté."}
      </p>
      {credit && sourceLabel ? <p className="text-sm">En référence à la facture {sourceLabel}</p> : null}
      {document.vat_regime === "standard" ? (
        <p className="text-sm">N° TVA : {sellerVatNumber(document) || "à renseigner dans les réglages"}</p>
      ) : null}
      {locked ? (
        <p className="text-sm">Régime : {regimeLabel(document.vat_regime)}</p>
      ) : (
        <fieldset className="grid gap-2 text-sm">
          <legend>Régime</legend>
          <label className="flex items-center gap-2"><input type="radio" name="vat_regime" value="micro" defaultChecked={document.vat_regime === "micro"} /> Micro-entreprise (TVA non applicable)</label>
          <label className="flex items-center gap-2"><input type="radio" name="vat_regime" value="standard" defaultChecked={document.vat_regime === "standard"} /> Assujetti à la TVA</label>
        </fieldset>
      )}
      {locked ? (
        <p className="text-sm">SIREN client : {document.client_siren.trim() || "non renseigné (particuliers)"}</p>
      ) : (
        <label className="grid gap-1 text-sm">
          SIREN du client
          <input name="client_siren" value={siren} onChange={(event) => setSiren(event.target.value)} className="min-h-11 rounded-xl border border-line bg-transparent px-3" />
        </label>
      )}
      {sirenProblem ? <p className="text-sm text-danger" role="alert">{sirenProblem}</p> : null}
      {locked ? (
        <p className="text-sm">Nature de l&apos;opération : {document.operation_nature}</p>
      ) : (
        <label className="grid gap-1 text-sm">
          Nature de l&apos;opération
          <select name="operation_nature" defaultValue={document.operation_nature as OperationNature} className="min-h-11 rounded-xl border border-line bg-transparent px-3">
            {OPERATION_NATURES.map((nature) => (
              <option key={nature}>{nature}</option>
            ))}
          </select>
        </label>
      )}
      {locked ? (
        document.vat_regime === "standard" && document.vat_on_debit ? <p className="text-sm">Option pour le paiement de la TVA d&apos;après les débits</p> : null
      ) : (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="vat_on_debit" value="1" defaultChecked={document.vat_on_debit} />
          Option pour le paiement de la TVA d&apos;après les débits
        </label>
      )}
      {!credit ? (
        locked ? (
          <p className="text-sm">Échéance : {frenchDueDate(document.due_on) || "à préciser"}</p>
        ) : (
          <label className="grid gap-1 text-sm">
            Échéance
            <input type="date" name="due_on" defaultValue={document.due_on ?? ""} className="min-h-11 rounded-xl border border-line bg-transparent px-3" />
          </label>
        )
      ) : null}
      <ul className="grid gap-2 text-sm">
        {document.lines.map((line, index) => (
          <li key={`${line.label}-${index}`} className="flex flex-wrap items-center justify-between gap-2">
            <span>{line.label}</span>
            {locked ? (
              <span>{line.qty} × {formatEuros(signedCents(document.kind, line.unit_ht_cents))}</span>
            ) : (
              <span className="flex gap-2">
                <input type="hidden" name="line_label" value={line.label} />
                <input name="line_qty" defaultValue={String(line.qty)} className="min-h-11 w-16 rounded-xl border border-line bg-transparent px-2" />
                <input name="line_price" defaultValue={(line.unit_ht_cents / 100).toFixed(2).replace(".", ",")} className="min-h-11 w-28 rounded-xl border border-line bg-transparent px-2" />
              </span>
            )}
          </li>
        ))}
      </ul>
      {!locked ? <input type="hidden" name="deposit_cents" value={String(document.deposit_cents)} /> : null}
      <ul className="grid gap-1 text-sm">
        <li>{credit ? "Total HT à déduire" : "Total HT"} · {formatEuros(signedCents(document.kind, totals.ht))}</li>
        {document.vat_regime === "standard" ? <li>{credit ? "TVA 20 % à déduire" : "TVA 20 %"} · {formatEuros(signedCents(document.kind, totals.vat))}</li> : <li>TVA non applicable</li>}
        <li>{credit ? "Total TTC à déduire" : "Total TTC"} · {formatEuros(signedCents(document.kind, totals.ttc))}</li>
        {credit ? null : <li>Acompte déjà versé · {formatEuros(totals.deposit)}</li>}
        {credit ? null : <li className="font-medium">Reste à payer · {formatEuros(totals.due)}</li>}
      </ul>
      <div className="flex flex-wrap gap-2">
        <a className="inline-flex min-h-11 items-center rounded-full border border-line px-4 text-sm" href={`/api/billing-documents/${document.id}/pdf`}>
          PDF
        </a>
        {locked || !canWrite ? null : (
          <>
            <button type="submit" className="inline-flex min-h-11 items-center rounded-full border border-line px-4 text-sm" disabled={pending || Boolean(sirenProblem)}>
              Enregistrer le brouillon
            </button>
            <button
              type="button"
              className="inline-flex min-h-11 items-center rounded-full bg-ink px-4 text-sm text-ivory"
              disabled={pending || Boolean(sirenProblem)}
              onClick={(event) => {
                const form = event.currentTarget.form;
                if (form) void save(form, true);
              }}
            >
              Émettre la facture
            </button>
          </>
        )}
        {canWrite && document.kind === "invoice" && document.status === "issued" && !hasCredit ? (
          <button type="button" className="inline-flex min-h-11 items-center rounded-full border border-line px-4 text-sm" disabled={pending} onClick={() => void creditNote()}>
            Créer un avoir
          </button>
        ) : null}
        {document.kind === "invoice" && hasCredit ? (
          <p className="text-sm text-muted">Avoir émis{creditLabel ? ` : ${creditLabel}` : ""}</p>
        ) : null}
      </div>
    </form>
  );
}

function sellerVatNumber(document: BillingDocumentRow) {
  const snapshot = document.seller_snapshot;
  if (!snapshot || typeof snapshot !== "object") return "";
  if ("vatNumber" in snapshot && snapshot.vatNumber) return String(snapshot.vatNumber);
  if ("vat_number" in snapshot && snapshot.vat_number) return String(snapshot.vat_number);
  return "";
}

export function BillingIdentityForm({ identity }: { identity: BillingIdentity }) {
  const [message, setMessage] = useState<string | null>(identity.extended ? null : "Les champs légaux complets seront enregistrés après validation de la mise à jour.");
  const [pending, setPending] = useState(false);

  async function submit(formData: FormData) {
    setPending(true);
    const result = await saveBillingIdentity(formData);
    setMessage(result.error ?? "Mentions enregistrées");
    setPending(false);
  }

  return (
    <form action={submit} className="mt-6 grid gap-3 rounded-3xl border border-line p-4">
      <h2 className="text-lg font-medium">Mentions de facturation</h2>
      <label className="grid gap-1 text-sm">Nom ou raison sociale
        <input name="legal_name" defaultValue={identity.legalName} className="min-h-11 rounded-xl border border-line bg-transparent px-3" />
      </label>
      <label className="grid gap-1 text-sm">Adresse
        <input name="address" defaultValue={identity.address} className="min-h-11 rounded-xl border border-line bg-transparent px-3" />
      </label>
      <label className="grid gap-1 text-sm">SIRET
        <input name="siret" defaultValue={identity.siret} inputMode="numeric" className="min-h-11 rounded-xl border border-line bg-transparent px-3" />
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="vat_exempt" value="1" defaultChecked={identity.vatExempt} />
        Micro-entreprise (TVA non applicable)
      </label>
      <label className="grid gap-1 text-sm">N° TVA intracommunautaire
        <span className="text-xs text-muted">Requis en régime assujetti à la TVA, par exemple FR12345678901.</span>
        <input name="vat_number" defaultValue={identity.vatNumber} placeholder="FR12345678901" className="min-h-11 rounded-xl border border-line bg-transparent px-3" />
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="vat_on_debit" value="1" defaultChecked={identity.vatOnDebit} />
        Option pour le paiement de la TVA d&apos;après les débits
      </label>
      <button type="submit" disabled={pending} className="min-h-12 rounded-full bg-ink text-ivory">Enregistrer</button>
      {message ? <p className="text-sm" role="status">{message}</p> : null}
    </form>
  );
}
