"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { FileDrop } from "@/components/ui/file-drop";
import { Button } from "@/components/ui/button";
import { formatDateTime, formatFileSize } from "@/lib/domain/format";
import { messageFromError } from "@/lib/errors";
import { safeFileName, validateUpload } from "@/lib/domain/uploads";
import { removeOwnedFile, uploadOwnedFile } from "@/lib/upload-owned";
import { createClient } from "@/lib/supabase/client";
import { Badge } from "@/components/ui/badge";
import { SignaturePanel } from "@/components/wedding/signature-panel";
import { deleteDocument, shareDocument } from "@/server/actions/space";
import { requestSignature } from "@/server/actions/signatures";
import type { Tables } from "@/lib/database.types";

export function DocumentManager({
  weddingId,
  userId,
  documents,
  names,
  requests,
  canRequest,
  canSign,
  manage = true,
  canUpload,
  canModerate = false,
  vendors = [],
}: {
  weddingId: string;
  userId: string;
  documents: Tables<"documents">[];
  names: Record<string, string>;
  requests: Tables<"signature_requests">[];
  canRequest: boolean;
  canSign: boolean;
  manage?: boolean;
  canUpload?: boolean;
  canModerate?: boolean;
  vendors?: { userId: string; name: string }[];
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [chosen, setChosen] = useState<string[]>([]);
  const [progress, setProgress] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);
  const [hiddenId, setHiddenId] = useState<string | null>(null);
  const [restore, setRestore] = useState<{ document: Tables<"documents">; blob: Blob | null } | null>(null);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  async function onFiles(files: File[]) {
    setChosen(files.map((file) => file.name));
    setPending(true);
    setError(null);
    let failed = false;
    const supabase = createClient();
    for (let index = 0; index < files.length; index += 1) {
      const file = files[index];
      if (!file) continue;
      const check = validateUpload(file, "document");
      if (!check.ok) {
        setError(check.error);
        failed = true;
        continue;
      }
      setProgress(Math.round((index / files.length) * 100));
      const path = `${weddingId}/${userId}/${crypto.randomUUID()}-${safeFileName(file.name)}`;
      const uploaded = await uploadOwnedFile("wedding-documents", path, file, () => alive.current);
      if (uploaded.error || !alive.current) {
        if (uploaded.error) setError(uploaded.error);
        if (!alive.current) await removeOwnedFile("wedding-documents", path);
        failed = true;
        continue;
      }
      // Pas de .select() ici : la policy de lecture ne voit pas la ligne
      // pendant le retour, Postgres annule l'insert, et aucune ligne n'est créée.
      const inserted = await supabase.from("documents").insert({
        wedding_id: weddingId,
        uploaded_by: userId,
        storage_path: path,
        file_name: file.name.slice(0, 180),
        mime_type: file.type,
        size_bytes: file.size,
      });
      if (inserted.error || !alive.current) {
        await removeOwnedFile("wedding-documents", path);
        if (!inserted.error) {
          const row = await supabase.from("documents").select("id").eq("wedding_id", weddingId).eq("storage_path", path).maybeSingle();
          if (row.data?.id) {
            const form = new FormData();
            form.set("id", row.data.id);
            form.set("wedding_id", weddingId);
            await deleteDocument(form);
          }
        }
        if (inserted.error) setError(messageFromError(inserted.error));
        failed = true;
      }
    }
    setProgress(failed ? null : 100);
    setPending(false);
    if (!failed) setAdding(false);
    router.refresh();
  }

  const upload = canUpload ?? manage;
  const showDrop = upload && (adding || pending);

  return (
    <div className="min-w-0 space-y-4">
      {documents.length === 0 ? <p className="text-sm leading-6 text-muted">Aucun document pour l&apos;instant.</p> : null}
      {documents.filter((document) => document.id !== hiddenId).length > 0 ? (
      <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line">
        {documents.filter((document) => document.id !== hiddenId).map((document) => {
          const canRemove = document.uploaded_by === userId || canModerate;
          const request = requests.find((item) => item.document_id === document.id);
          return (
          <li key={document.id} className="flex flex-col gap-3 px-4 py-4">
            <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="break-words font-medium">{document.file_name}</p>
                <p className="mt-1 text-xs text-muted">
                  {formatFileSize(document.size_bytes)} · {names[document.uploaded_by] ?? "Membre"} · {formatDateTime(document.created_at)}
                </p>
                {request?.status === "signed" ? (
                  <div className="mt-2">
                    <Badge>Signé</Badge>
                  </div>
                ) : null}
                {request?.status === "pending" ? <p className="mt-2 text-xs text-gold-deep">Signature demandée</p> : null}
              </div>
              <div className="flex flex-wrap gap-2">
                <a
                  href={`/api/documents/${document.id}`}
                  className="inline-flex min-h-11 items-center rounded-full border border-line px-3 text-sm hover:border-gold"
                >
                  Télécharger
                </a>
                {request?.status === "signed" ? (
                  <a
                    href={`/api/documents/${document.id}/certificate`}
                    className="inline-flex min-h-11 items-center rounded-full border border-line px-3 text-sm"
                  >
                    Certificat
                  </a>
                ) : null}
                {canRequest && canRemove && document.mime_type === "application/pdf" && !request ? (
                  <form action={requestSignature}>
                    <input type="hidden" name="document_id" value={document.id} />
                    <input type="hidden" name="wedding_id" value={weddingId} />
                    <Button type="submit" variant="secondary">
                      Demander la signature
                    </Button>
                  </form>
                ) : null}
                {canRemove ? (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => {
                      void (async () => {
                        const supabase = createClient();
                        const downloaded = await supabase.storage.from("wedding-documents").download(document.storage_path);
                        const form = new FormData();
                        form.set("id", document.id);
                        form.set("wedding_id", weddingId);
                        setHiddenId(document.id);
                        const result = await deleteDocument(form);
                        if (result.error) {
                          setHiddenId(null);
                          setError(result.error);
                          return;
                        }
                        setRestore({ document, blob: downloaded.data });
                      })();
                    }}
                  >
                    Supprimer
                  </Button>
                ) : null}
                {canModerate && vendors.length > 0 ? (
                  <form action={shareDocument} className="flex items-center gap-2">
                    <input type="hidden" name="document_id" value={document.id} />
                    <input type="hidden" name="wedding_id" value={weddingId} />
                    <select name="vendor_user_id" className="min-h-11 rounded-full border border-line bg-paper px-3 text-sm" aria-label={`Partager ${document.file_name}`}>
                      {vendors.map((vendor) => (
                        <option key={vendor.userId} value={vendor.userId}>{vendor.name}</option>
                      ))}
                    </select>
                    <Button type="submit" variant="secondary">Partager</Button>
                  </form>
                ) : null}
              </div>
            </div>
            {canSign && request?.status === "pending" ? (
              <SignaturePanel requestId={request.id} weddingId={weddingId} />
            ) : null}
            {request?.status === "signed" ? (
              <p className="text-sm text-muted">
                Signé par {request.signer_name}
                {request.signed_at ? ` · ${formatDateTime(request.signed_at)}` : ""}. Signature électronique simple (eIDAS SES).
              </p>
            ) : null}
          </li>
          );
        })}
      </ul>
      ) : null}
      {upload && showDrop ? (
        <FileDrop
          accept=".pdf,.txt,.doc,.docx,.jpg,.jpeg,.png,.webp,application/pdf,text/plain,image/jpeg,image/png,image/webp"
          multiple
          compact
          disabled={pending}
          hint="PDF, Word, texte, JPG, PNG ou WebP · 10 Mo maximum."
          names={chosen}
          progress={progress}
          onFiles={(files) => void onFiles(files)}
        />
      ) : null}
      {upload && !showDrop ? (
        <Button type="button" variant="secondary" onClick={() => setAdding(true)}>
          Ajouter un document
        </Button>
      ) : null}
      {error ? <Alert>{error}</Alert> : null}
      {restore ? (
        <div className="fixed inset-x-4 bottom-24 z-50 flex items-center justify-between gap-3 rounded-2xl bg-ink px-4 py-3 text-sm text-ivory md:bottom-8 md:left-auto md:right-8 md:w-96" role="status">
          <p>Document retiré</p>
          <button
            type="button"
            className="min-h-11"
            onClick={() => {
              const pending = restore;
              setRestore(null);
              setHiddenId(null);
              void (async () => {
                if (!pending.blob) {
                  setError("Le fichier n'a pas pu être rétabli.");
                  router.refresh();
                  return;
                }
                const file = new File([pending.blob], pending.document.file_name, { type: pending.document.mime_type });
                const path = `${weddingId}/${userId}/${crypto.randomUUID()}-${safeFileName(file.name)}`;
                const uploaded = await uploadOwnedFile("wedding-documents", path, file, () => true);
                if (uploaded.error) {
                  setError(uploaded.error);
                  return;
                }
                const supabase = createClient();
                const inserted = await supabase.from("documents").insert({
                  wedding_id: weddingId,
                  uploaded_by: userId,
                  storage_path: path,
                  file_name: pending.document.file_name,
                  mime_type: pending.document.mime_type,
                  size_bytes: file.size,
                });
                if (inserted.error) {
                  await removeOwnedFile("wedding-documents", path);
                  setError(messageFromError(inserted.error));
                  return;
                }
                router.refresh();
              })();
            }}
          >
            Annuler
          </button>
        </div>
      ) : null}
    </div>
  );
}
