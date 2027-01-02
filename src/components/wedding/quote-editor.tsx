"use client";

import { useMemo, useState } from "react";
import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, SelectInput, TextArea, TextInput } from "@/components/ui/field";
import { QUOTE_LINE_KINDS, formatLineDiscountNote, formatQuoteLineAmount, quoteLineKindLabel, quoteTotals, type QuoteLineInput } from "@/lib/domain/quote-lines";
import { formatEuros } from "@/lib/domain/money";
import { saveQuoteDraft } from "@/server/actions/quote-cycle";

type CatalogItem = { id: string; title: string; description: string; unit_price_cents: number; default_quantity: number; kind: string };

const emptyLine = (): QuoteLineInput => ({
  kind: "service",
  title: "",
  description: "",
  quantity: 1,
  unitPriceCents: 0,
  discountPercent: 0,
  discountCents: 0,
  optional: false,
  selected: true,
});

export function QuoteEditor({
  weddingId,
  quoteId,
  catalog,
  vatMention,
  initial,
}: {
  weddingId: string;
  quoteId: string | null;
  catalog: CatalogItem[];
  vatMention?: string;
  initial?: {
    title: string;
    notes: string;
    depositKind: "percent" | "amount";
    depositValue: number;
    discountKind: "percent" | "amount";
    discountValue: number;
    validUntil: string;
    lines: QuoteLineInput[];
  };
}) {
  const action = saveQuoteDraft.bind(null, weddingId, quoteId);
  const [state, formAction, pending] = useActionState(action, {});
  const [lines, setLines] = useState<QuoteLineInput[]>(initial?.lines?.length ? initial.lines : [emptyLine()]);
  const [discountKind, setDiscountKind] = useState<"percent" | "amount">(initial?.discountKind ?? "percent");
  const [discountValue, setDiscountValue] = useState(initial?.discountKind === "amount" ? (initial.discountValue / 100).toFixed(2) : String(initial?.discountValue ?? 0));
  const totals = useMemo(
    () =>
      quoteTotals(lines.filter((line) => line.title.trim()), {
        kind: discountKind,
        value: discountKind === "amount" ? Math.round((Number(discountValue.replace(",", ".")) || 0) * 100) : Number(discountValue.replace(",", ".")) || 0,
      }),
    [lines, discountKind, discountValue],
  );

  function update(index: number, patch: Partial<QuoteLineInput>) {
    setLines((current) => current.map((line, i) => (i === index ? { ...line, ...patch } : line)));
  }

  return (
    <Card>
      <h2 className="text-lg font-semibold">{quoteId ? "Modifier le devis" : "Nouveau devis"}</h2>
      <form action={formAction} className="mt-3 grid gap-4">
        <Field label="Titre">
          <TextInput name="title" required defaultValue={initial?.title ?? ""} placeholder="Reportage du mariage" />
        </Field>
        <div className="grid gap-3">
          {lines.map((line, index) => (
            <div key={index} className="grid gap-2 rounded-2xl border border-line p-3">
              <div className="grid gap-2 sm:grid-cols-2">
                <Field label="Prestation">
                  <TextInput name="line_title" value={line.title} onChange={(event) => update(index, { title: event.target.value })} required={index === 0} />
                </Field>
                <Field label="Type">
                  <SelectInput name="line_kind" value={line.kind} onChange={(event) => update(index, { kind: event.target.value as QuoteLineInput["kind"], optional: event.target.value === "option" })}>
                    {QUOTE_LINE_KINDS.map((kind) => (
                      <option key={kind} value={kind}>
                        {quoteLineKindLabel(kind)}
                      </option>
                    ))}
                  </SelectInput>
                </Field>
              </div>
              <Field label="Description">
                <TextArea name="line_description" value={line.description} onChange={(event) => update(index, { description: event.target.value })} />
              </Field>
              <div className="grid gap-2 sm:grid-cols-3">
                <Field label="Quantité">
                  <TextInput name="line_quantity" inputMode="decimal" value={String(line.quantity)} onChange={(event) => update(index, { quantity: Number(event.target.value.replace(",", ".")) || 1 })} />
                </Field>
                <Field label="Prix unitaire (€)">
                  <TextInput
                    name="line_price"
                    inputMode="decimal"
                    value={String(line.unitPriceCents / 100)}
                    onChange={(event) => update(index, { unitPriceCents: Math.round((Number(event.target.value.replace(",", ".")) || 0) * 100) })}
                  />
                </Field>
                <Field label="Remise (%)">
                  <TextInput name="line_discount" inputMode="decimal" value={String(line.discountPercent)} onChange={(event) => update(index, { discountPercent: Number(event.target.value.replace(",", ".")) || 0 })} />
                </Field>
              </div>
              <Field label="Remise (€)">
                <TextInput
                  name="line_discount_amount"
                  inputMode="decimal"
                  value={String((line.discountCents ?? 0) / 100)}
                  onChange={(event) => update(index, { discountCents: Math.round((Number(event.target.value.replace(",", ".")) || 0) * 100) })}
                />
              </Field>
              <p className="text-sm text-muted">{formatQuoteLineAmount(line, formatEuros)}</p>
              {formatLineDiscountNote(line, formatEuros) ? (
                <p className="text-sm text-muted">{formatLineDiscountNote(line, formatEuros)}</p>
              ) : null}
              <input type="hidden" name="line_optional" value={line.optional || line.kind === "option" ? "1" : "0"} />
              <input type="hidden" name="line_catalog" value={line.catalogItemId ?? ""} />
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={line.optional || line.kind === "option"} onChange={(event) => update(index, { optional: event.target.checked })} />
                Option au choix du couple
              </label>
            </div>
          ))}
        </div>
        {catalog.length > 0 ? (
          <Field label="Ajouter depuis le catalogue">
            <SelectInput
              defaultValue=""
              onChange={(event) => {
                const item = catalog.find((row) => row.id === event.target.value);
                if (!item) return;
                setLines((current) => [
                  ...current,
                  {
                    kind: (item.kind as QuoteLineInput["kind"]) || "service",
                    title: item.title,
                    description: item.description,
                    quantity: Number(item.default_quantity) || 1,
                    unitPriceCents: item.unit_price_cents,
                    discountPercent: 0,
                    discountCents: 0,
                    optional: item.kind === "option",
                    selected: item.kind !== "option",
                    catalogItemId: item.id,
                  },
                ]);
                event.target.value = "";
              }}
            >
              <option value="">Choisir une prestation</option>
              {catalog.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.title}
                </option>
              ))}
            </SelectInput>
          </Field>
        ) : null}
        <Button type="button" variant="secondary" onClick={() => setLines((current) => [...current, emptyLine()])}>
          Ajouter une ligne
        </Button>
        <p className="text-sm">Sous-total retenu : {formatEuros(totals.afterLinesCents)}</p>
        <p className="text-sm">Remise : {formatEuros(totals.discountCents)}</p>
        <p className="text-sm">Total : {formatEuros(totals.totalCents)}</p>
        {vatMention ? <p className="text-sm text-muted">{vatMention}</p> : null}
        <div className="grid gap-2 sm:grid-cols-2">
          <Field label="Remise globale">
            <SelectInput name="discount_kind" value={discountKind} onChange={(event) => setDiscountKind(event.target.value === "amount" ? "amount" : "percent")}>
              <option value="percent">Pourcentage</option>
              <option value="amount">Montant</option>
            </SelectInput>
          </Field>
          <Field label="Valeur de la remise globale">
            <TextInput name="discount_value" value={discountValue} onChange={(event) => setDiscountValue(event.target.value)} />
          </Field>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          <Field label="Acompte">
            <SelectInput name="deposit_kind" defaultValue={initial?.depositKind ?? "percent"}>
              <option value="percent">Pourcentage</option>
              <option value="amount">Montant</option>
            </SelectInput>
          </Field>
          <Field label="Valeur de l'acompte">
            <TextInput name="deposit_value" defaultValue={String(initial?.depositKind === "amount" ? (initial.depositValue / 100).toFixed(2) : (initial?.depositValue ?? 30))} />
          </Field>
        </div>
        <Field label="Validité du devis">
          <TextInput name="valid_until" type="date" defaultValue={initial?.validUntil ?? ""} />
        </Field>
        <Field label="Notes">
          <TextArea name="notes" defaultValue={initial?.notes ?? ""} />
        </Field>
        {state.error ? <Alert>{state.error}</Alert> : null}
        {state.success ? <Alert tone="success">{state.success}</Alert> : null}
        <Button type="submit" disabled={pending}>
          {pending ? "Enregistrement…" : "Enregistrer le devis"}
        </Button>
      </form>
    </Card>
  );
}
