"use client";

import { useState } from "react";
import { createLegalInvoice, saveBillingIdentity } from "@/server/actions/billing-documents";
import type { BillingIdentity, BillingDocumentRow } from "@/server/billing-documents";

export function BillingDesk({
  weddingId,
  quoteId,
  ready,
  reason,
  documents,
}: {
  weddingId: string;
  quoteId: string | null;
  ready: boolean;
  reason: string;
  documents: BillingDocumentRow[];
}) {
  const [message, setMessage] = useState<string | null>(ready ? null : reason);
  const [pending, setPending] = useState(false);

  async function create() {
    if (!quoteId) return;
    setPending(true);
    const data = new FormData();
    data.set("wedding_id", weddingId);
    data.set("quote_id", quoteId);
    const result = await createLegalInvoice(data);
    setMessage(result.error ?? "Brouillon préparé. Il reste local à votre compte dès que la mise à jour est en place.");
    setPending(false);
  }

  return (
    <section className="rounded-3xl border border-[#c6a15b] bg-[#141414] p-4 text-[#f6f1e8]">
      <h2 className="font-serif text-2xl">Facture légale</h2>
      <p className="mt-2 text-sm text-[#e7e0d6]">Le solde indiqué sur le devis reste indicatif. Aucun encaissement ne passe par Ringlink.</p>
      {documents.length ? (
        <ul className="mt-3 grid gap-2 text-sm">
          {documents.map((document) => (
            <li key={document.id}>{document.number_label ?? "Brouillon"} · {document.kind === "credit_note" ? "Avoir" : "Facture"} · {document.status === "issued" ? "Émise" : "Brouillon"}</li>
          ))}
        </ul>
      ) : null}
      {quoteId && ready ? (
        <button type="button" className="mt-4 inline-flex min-h-12 w-full items-center justify-center rounded-full bg-[#f6f1e8] px-4 text-[#121417]" disabled={pending} onClick={() => void create()}>
          Créer la facture
        </button>
      ) : null}
      {message ? <p className="mt-3 text-sm text-[#ffd7a8]" role="status">{message}</p> : null}
    </section>
  );
}

export function BillingIdentityForm({ identity }: { identity: BillingIdentity }) {
  const [message, setMessage] = useState<string | null>(identity.extended ? null : "Les champs légaux complets seront enregistrés après validation de la mise à jour.");
  const [pending, setPending] = useState(false);

  async function submit(formData: FormData) {
    setPending(true);
    const result = await saveBillingIdentity(formData);
    setMessage(result.error ?? "Identité de facturation enregistrée.");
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
        <input name="vat_number" defaultValue={identity.vatNumber} className="min-h-11 rounded-xl border border-line bg-transparent px-3" />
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
