"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, SelectInput, TextInput } from "@/components/ui/field";
import { bubbleStatusLabel, isBubbleStatus, type BubbleStatus } from "@/lib/domain/bubble";
import { formatBudgetEuros } from "@/lib/domain/money";
import { safeFileName, validateUpload } from "@/lib/domain/uploads";
import { createClient } from "@/lib/supabase/client";
import { recordBubbleDocument, removeBubbleDocument, setBubbleStatus } from "@/server/actions/bubble";

export type BubbleFile = {
  id: string;
  title: string;
  fileName: string;
  storagePath: string;
  status: BubbleStatus;
  amountCents: number | null;
  url: string | null;
};

export function BubbleFiles({
  weddingId,
  vendorUserId,
  files,
}: {
  weddingId: string;
  vendorUserId: string;
  files: BubbleFile[];
}) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState("quote");
  const [amount, setAmount] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [note, setNote] = useState("");
  const [pending, setPending] = useState(false);

  async function upload() {
    if (!file) {
      setNote("Choisissez un PDF ou une image.");
      return;
    }
    const check = validateUpload(file, "document");
    if (!check.ok) {
      setNote(check.error);
      return;
    }
    setPending(true);
    setNote("");
    const path = `${weddingId}/${vendorUserId}/${crypto.randomUUID()}-${safeFileName(file.name)}`;
    const supabase = createClient();
    const stored = await supabase.storage.from("vendor-bubbles").upload(path, file, { contentType: file.type, upsert: false });
    if (stored.error) {
      setPending(false);
      setNote("Le coffre n'est pas encore ouvert.");
      return;
    }
    const cents = amount.trim() ? Math.round(Number(amount.replace(",", ".")) * 100) : null;
    const result = await recordBubbleDocument(weddingId, vendorUserId, {
      kind: file.type.startsWith("image/") ? "image" : kind,
      title: title || file.name,
      fileName: file.name,
      storagePath: path,
      amountCents: cents !== null && Number.isFinite(cents) ? cents : null,
    });
    setPending(false);
    if (result.error) {
      await supabase.storage.from("vendor-bubbles").remove([path]);
      setNote(result.error);
      return;
    }
    setTitle("");
    setAmount("");
    setFile(null);
    router.refresh();
  }

  return (
    <div className="grid min-w-0 gap-4">
      <ul className="grid gap-2">
        {files.map((item) => (
          <li key={item.id} className="grid min-w-0 gap-2 rounded-3xl border border-line px-4 py-3">
            <div className="min-w-0">
              <p className="break-words font-medium">{item.title}</p>
              <p className="break-words text-sm text-muted">
                {item.fileName}
                {item.amountCents !== null ? ` · ${formatBudgetEuros(item.amountCents)}` : ""}
              </p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <label className="grid min-w-0 flex-1 gap-1 text-xs text-muted">
                Statut
                <select
                  className="min-h-12 rounded-2xl border border-line bg-paper px-3 text-sm text-ink"
                  value={item.status}
                  aria-label={`Statut de ${item.title}`}
                  onChange={(event) => {
                    if (!isBubbleStatus(event.target.value)) return;
                    void setBubbleStatus(weddingId, vendorUserId, item.id, event.target.value).then(() => router.refresh());
                  }}
                >
                  <option value="to_sign">{bubbleStatusLabel("to_sign")}</option>
                  <option value="signed">{bubbleStatusLabel("signed")}</option>
                  <option value="paid">{bubbleStatusLabel("paid")}</option>
                </select>
              </label>
              {item.url ? (
                <a href={item.url} className="inline-flex min-h-12 items-center text-sm underline" target="_blank" rel="noreferrer">
                  Ouvrir
                </a>
              ) : null}
              <button
                type="button"
                className="min-h-12 text-left text-sm text-muted underline"
                onClick={() => void removeBubbleDocument(weddingId, vendorUserId, item.id, item.storagePath).then(() => router.refresh())}
              >
                Supprimer
              </button>
            </div>
          </li>
        ))}
        {files.length === 0 ? <li className="text-sm text-muted">Aucun document.</li> : null}
      </ul>
      <form
        className="grid min-w-0 gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          void upload();
        }}
      >
        <Field label="Titre">
          <TextInput value={title} onChange={(event) => setTitle(event.target.value)} maxLength={120} placeholder="Devis, contrat, facture" />
        </Field>
        <Field label="Type">
          <SelectInput value={kind} onChange={(event) => setKind(event.target.value)}>
            <option value="quote">Devis</option>
            <option value="contract">Contrat</option>
            <option value="invoice">Facture</option>
            <option value="other">Autre</option>
          </SelectInput>
        </Field>
        <Field label="Montant">
          <TextInput inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="0" />
        </Field>
        <Field label="PDF ou image">
          <input
            type="file"
            accept="application/pdf,image/jpeg,image/png,image/webp"
            className="block w-full min-w-0 text-sm"
            onChange={(event) => setFile(event.target.files?.[0] ?? null)}
          />
        </Field>
        {note ? <Alert>{note}</Alert> : null}
        <Button type="submit" disabled={pending}>
          {pending ? "Envoi…" : "Ajouter au coffre"}
        </Button>
      </form>
    </div>
  );
}
