"use client";

import { useState } from "react";
import { Alert } from "@/components/ui/alert";
import { COUPLE_VAULT_RUBRICS, coupleVaultLabel } from "@/lib/domain/vault";
import { safeFileName, validateUpload } from "@/lib/domain/uploads";
import { createClient } from "@/lib/supabase/client";
import { addVaultItem, removeVaultItem } from "@/server/actions/vault";

type Stored = { id: string; kind: string; label: string; file_name: string | null; url?: string | null };

export function CoupleVaultBoard({
  weddingId,
  userId,
  stored,
  preview = false,
}: {
  weddingId: string;
  userId: string;
  stored: Stored[];
  preview?: boolean;
}) {
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<string>(COUPLE_VAULT_RUBRICS[0].kind);
  const [pending, setPending] = useState(false);

  async function upload(file: File) {
    if (preview) {
      setNotice("Aperçu : aucun fichier n'est enregistré.");
      return;
    }
    const check = validateUpload(file, "document");
    if (!check.ok) {
      setError(check.error);
      return;
    }
    const rubric = COUPLE_VAULT_RUBRICS.find((item) => item.kind === kind) ?? COUPLE_VAULT_RUBRICS[0];
    setPending(true);
    setError(null);
    const supabase = createClient();
    const path = `${weddingId}/${userId}/vault-${crypto.randomUUID()}-${safeFileName(file.name)}`;
    const uploaded = await supabase.storage.from("wedding-documents").upload(path, file, { contentType: file.type, upsert: false });
    if (uploaded.error) {
      setPending(false);
      setError(uploaded.error.message);
      return;
    }
    const form = new FormData();
    form.set("kind", rubric.kind);
    form.set("label", rubric.label);
    form.set("storage_path", path);
    form.set("file_name", file.name);
    form.set("mime_type", file.type);
    const result = await addVaultItem(weddingId, {}, form);
    setPending(false);
    if (result.error) setError(result.error);
    else window.location.reload();
  }

  const groups = [
    ...COUPLE_VAULT_RUBRICS.map((rubric) => ({
      kind: rubric.kind,
      label: rubric.label,
      files: stored.filter((row) => row.kind === rubric.kind || (rubric.kind === "proof" && row.kind === "address")),
    })),
    {
      kind: "other",
      label: "Autres pièces",
      files: stored.filter((row) => !COUPLE_VAULT_RUBRICS.some((rubric) => rubric.kind === row.kind) && row.kind !== "address"),
    },
  ].filter((group) => group.files.length > 0 || group.kind !== "other");

  return (
    <div className="grid min-w-0 gap-6">
      {error ? <Alert>{error}</Alert> : null}
      {notice ? <p role="status" className="text-sm text-muted">{notice}</p> : null}
      <button
        type="button"
        className="inline-flex min-h-12 w-full items-center justify-center rounded-full border border-line px-4 text-[15px] font-medium"
        onClick={() => setOpen((value) => !value)}
      >
        Ajouter une pièce
      </button>
      {open ? (
        <div className="grid min-w-0 gap-3">
          <label className="grid gap-1 text-sm">
            Rubrique
            <select
              className="min-h-11 w-full rounded-xl border border-line bg-paper px-3 text-ink"
              value={kind}
              onChange={(event) => setKind(event.target.value)}
            >
              {COUPLE_VAULT_RUBRICS.map((rubric) => (
                <option key={rubric.kind} value={rubric.kind}>
                  {rubric.label}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-sm">
            Fichier
            <input
              type="file"
              accept="application/pdf,image/jpeg,image/png,image/webp,.pdf,.doc,.docx,.txt"
              disabled={pending}
              className="block w-full min-w-0 max-w-full text-sm"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void upload(file);
              }}
            />
          </label>
        </div>
      ) : null}
      {groups.map((group) => (
        <section key={group.kind} className="min-w-0">
          <h2 className="text-[13px] font-medium text-muted">{group.label}</h2>
          {group.files.length === 0 ? <p className="mt-2 text-[15px] text-muted">Aucune pièce</p> : null}
          <ul className="mt-1 divide-y divide-line">
            {group.files.map((file) => (
              <li key={file.id} className="flex min-w-0 items-center justify-between gap-3 py-3">
                <span className="min-w-0">
                  <span className="block truncate text-[15px]">{file.file_name || file.label}</span>
                  <span className="block truncate text-[13px] text-muted">{coupleVaultLabel(file.kind, file.label)}</span>
                </span>
                <span className="flex shrink-0 items-center gap-3 text-sm">
                  {file.url ? (
                    <a className="underline" href={file.url} target="_blank" rel="noreferrer">
                      Ouvrir
                    </a>
                  ) : null}
                  {preview ? null : (
                    <form action={removeVaultItem}>
                      <input type="hidden" name="wedding_id" value={weddingId} />
                      <input type="hidden" name="id" value={file.id} />
                      <button type="submit" className="text-muted underline">
                        Supprimer
                      </button>
                    </form>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
