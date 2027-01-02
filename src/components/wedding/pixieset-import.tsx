"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { sectionFromPath } from "@/lib/domain/gallery-catalog";
import { galleryUploadRejectReason } from "@/lib/domain/gallery-access";
import { readApiJson, tooHeavyMessage } from "@/lib/domain/upload-limits";
import { jpegTakenAt, makeDerivative } from "@/lib/gallery/derivatives";
import { listZipJpegs, readZipJpeg, type ZipJpegRef } from "@/lib/gallery/zip-read";

type WeddingOption = { id: string; title: string };

type Source = {
  id: string;
  label: string;
  weddingId: string;
  zip?: File;
  files?: File[];
  expected: number;
  imported: number;
  missing: string[];
  status: "pret" | "envoi" | "ok" | "erreur";
};

function folderLabel(file: File | undefined): string {
  const path = (file as File & { webkitRelativePath?: string } | undefined)?.webkitRelativePath || "";
  return path.split("/").filter(Boolean)[0] || "Dossier";
}

function matchWedding(label: string, weddings: WeddingOption[]): string {
  const folded = label.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  return weddings.find((wedding) => folded.includes(wedding.title.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().split(" ")[0] ?? ""))?.id ?? "";
}

async function put(url: string, body: Blob, type: string) {
  const response = await fetch(url, { method: "PUT", headers: { "Content-Type": type }, body });
  if (response.status === 413) throw new Error(tooHeavyMessage(url.startsWith("/api/") ? "4,5 Mo" : "40 Mo"));
  if (!response.ok) {
    const payload = await readApiJson<{ error?: string }>(response);
    throw new Error(payload.error || "Envoi interrompu.");
  }
}

async function uploadPhoto(weddingId: string, file: File, section: string) {
  const presign = await fetch("/api/galerie/presign", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ weddingId, name: file.name, size: file.size, type: file.type || "image/jpeg", section }),
  });
  const payload = await readApiJson<{
    duplicate?: boolean;
    id?: string;
    hd?: { url: string };
    thumb?: { url: string };
    web?: { url: string };
    multipart?: { key: string; uploadId: string; partSize: number; parts: { partNumber: number; url: string }[] } | null;
    error?: string;
  }>(presign);
  if (payload.duplicate) return;
  if (!payload.id || !payload.thumb || !payload.web) throw new Error(payload.error || "Envoi impossible.");
  const thumb = await makeDerivative(file, 400);
  const web = await makeDerivative(file, 2048);
  let multipart: { key: string; uploadId: string; parts: { partNumber: number; etag: string }[] } | undefined;
  if (payload.multipart) {
    const etags: { partNumber: number; etag: string }[] = [];
    for (const part of payload.multipart.parts) {
      const start = (part.partNumber - 1) * payload.multipart.partSize;
      const chunk = file.slice(start, Math.min(file.size, start + payload.multipart.partSize));
      const response = await fetch(part.url, { method: "PUT", body: chunk });
      if (!response.ok) throw new Error("Envoi interrompu.");
      etags.push({ partNumber: part.partNumber, etag: response.headers.get("ETag") || response.headers.get("etag") || "" });
    }
    multipart = { key: payload.multipart.key, uploadId: payload.multipart.uploadId, parts: etags };
  } else if (payload.hd) {
    await put(payload.hd.url, file, file.type || "image/jpeg");
  } else {
    throw new Error("Envoi impossible.");
  }
  await put(payload.thumb.url, thumb, "image/jpeg");
  await put(payload.web.url, web, "image/jpeg");
  const takenAt = await jpegTakenAt(file);
  const complete = await fetch("/api/galerie/complete", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      weddingId,
      id: payload.id,
      name: file.name,
      size: file.size,
      section,
      takenAt,
      importOrder: "pixieset",
      multipart,
    }),
  });
  if (!complete.ok) throw new Error("La photo n'a pas été enregistrée.");
}

export function PixiesetImport({ weddings }: { weddings: WeddingOption[] }) {
  const [step, setStep] = useState<"import" | "choix" | "progression" | "verification">("import");
  const [sources, setSources] = useState<Source[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const totalExpected = useMemo(() => sources.reduce((sum, source) => sum + source.expected, 0), [sources]);
  const totalImported = useMemo(() => sources.reduce((sum, source) => sum + source.imported, 0), [sources]);

  async function addFiles(list: FileList | File[]) {
    const files = Array.from(list);
    const rejected = files
      .filter((file) => !/\.zip$/i.test(file.name) && file.type !== "application/zip")
      .map((file) => galleryUploadRejectReason(file))
      .filter((reason): reason is string => Boolean(reason));
    if (rejected.length > 0) setError(rejected.join(" "));
    const next: Source[] = [];
    for (const file of files) {
      if (/\.zip$/i.test(file.name) || file.type === "application/zip") {
        const entries = await listZipJpegs(file);
        next.push({
          id: `${file.name}-${file.size}`,
          label: file.name.replace(/\.zip$/i, ""),
          weddingId: matchWedding(file.name.replace(/\.zip$/i, ""), weddings) || weddings[0]?.id || "",
          zip: file,
          expected: entries.length,
          imported: 0,
          missing: [],
          status: "pret",
        });
      }
    }
    const loose = files.filter((file) => (file.type === "image/jpeg" || /\.jpe?g$/i.test(file.name)) && !galleryUploadRejectReason(file));
    if (loose.length > 0) {
      next.push({
        id: `dossier-${loose.length}-${loose[0]?.name ?? "photos"}`,
        label: folderLabel(loose[0]),
        weddingId: matchWedding(folderLabel(loose[0]), weddings) || weddings[0]?.id || "",
        files: loose,
        expected: loose.length,
        imported: 0,
        missing: [],
        status: "pret",
      });
    }
    setSources((current) => [...current, ...next]);
  }

  async function runImport() {
    setBusy(true);
    setError(null);
    setStep("progression");
    const copy: Source[] = sources.map((source) => ({ ...source, status: "envoi", imported: 0, missing: [] }));
    setSources(copy);
    for (const source of copy) {
      try {
        if (source.zip) {
          const entries = await listZipJpegs(source.zip);
          for (const entry of entries) {
            try {
              const bytes = await readZipJpeg(source.zip, entry as ZipJpegRef);
              const file = new File([bytes as BlobPart], entry.name, { type: "image/jpeg" });
              await uploadPhoto(source.weddingId, file, sectionFromPath(entry.path));
              source.imported += 1;
            } catch {
              source.missing.push(entry.path);
            }
            setSources([...copy]);
          }
        } else {
          for (const file of source.files ?? []) {
            try {
              const path = (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name;
              await uploadPhoto(source.weddingId, file, sectionFromPath(path));
              source.imported += 1;
            } catch {
              source.missing.push(file.name);
            }
            setSources([...copy]);
          }
        }
        source.status = source.missing.length === 0 ? "ok" : "erreur";
      } catch (caught) {
        source.status = "erreur";
        setError(caught instanceof Error ? caught.message : "Import interrompu.");
      }
      setSources([...copy]);
    }
    setBusy(false);
    setStep("verification");
  }

  return (
    <div className="mq-livraisons">
      <div className="wrap galerie-wrap">
        <p className="fine">
          <Link href="/galerie">Galeries</Link>
        </p>
        <h1>Import par lot</h1>
        <p className="fine">Plusieurs dossiers ou fichiers d’un coup, chacun rattaché à un mariage. L’ordre Pixieset est conservé. Aucun e-mail n’est envoyé.</p>
        <ol className="galerie-steps">
          <li className={step === "import" ? "on" : ""}>1. Fichier</li>
          <li className={step === "choix" ? "on" : ""}>2. Choix des galeries</li>
          <li className={step === "progression" ? "on" : ""}>3. Import</li>
          <li className={step === "verification" ? "on" : ""}>4. Vérification</li>
        </ol>
        {step === "import" ? (
          <section
            className="galerie-drop"
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault();
              void addFiles(event.dataTransfer.files);
            }}
          >
            <h2>Déposer plusieurs galeries</h2>
            <p className="fine">Ajoutez plusieurs zip ou dossiers. Chaque lot se rattache ensuite à un mariage. Les dossiers du zip deviennent les sections.</p>
            <label className="galerie-btn">
              Choisir un zip
              <input type="file" accept=".zip,application/zip" multiple hidden onChange={(event) => void addFiles(event.target.files ?? [])} />
            </label>
            <label className="galerie-btn">
              Choisir un dossier
              <input type="file" accept="image/jpeg,.jpg,.jpeg" multiple hidden {...{ webkitdirectory: "", directory: "" }} onChange={(event) => void addFiles(event.target.files ?? [])} />
            </label>
            {sources.length > 0 ? <p className="fine">{sources.length} fichier{sources.length > 1 ? "s" : ""} prêt{sources.length > 1 ? "s" : ""} · {totalExpected} photos</p> : null}
            {error ? <p role="alert">{error}</p> : null}
            <button type="button" className="galerie-btn" disabled={sources.length === 0} onClick={() => setStep("choix")}>
              Continuer
            </button>
          </section>
        ) : null}
        {step === "choix" ? (
          <section className="galerie-share">
            <h2>Choisir les galeries</h2>
            {sources.map((source) => (
              <label key={source.id}>
                {source.label} · {source.expected} photos
                <select
                  value={source.weddingId}
                  onChange={(event) =>
                    setSources((current) => current.map((item) => (item.id === source.id ? { ...item, weddingId: event.target.value } : item)))
                  }
                >
                  {weddings.map((wedding) => (
                    <option key={wedding.id} value={wedding.id}>
                      {wedding.title}
                    </option>
                  ))}
                </select>
              </label>
            ))}
            <button type="button" className="galerie-btn" onClick={() => void runImport()}>
              Importer
            </button>
          </section>
        ) : null}
        {step === "progression" ? (
          <section className="galerie-share">
            <h2>Import en cours</h2>
            {sources.map((source) => (
              <div key={source.id}>
                <p>
                  {source.label} · {source.imported} / {source.expected}
                </p>
                <div className="galerie-bar">
                  <span style={{ width: `${(source.imported / Math.max(source.expected, 1)) * 100}%` }} />
                </div>
              </div>
            ))}
            {busy ? <p className="fine">Envoi de l’original, de la version web et de la miniature.</p> : null}
            {error ? <p role="alert">{error}</p> : null}
          </section>
        ) : null}
        {step === "verification" ? (
          <section>
            <h2>Vérification</h2>
            <table className="galerie-check">
              <thead>
                <tr>
                  <th>Galerie</th>
                  <th>Attendues</th>
                  <th>Importées</th>
                  <th>Écart</th>
                  <th>Fichiers manquants</th>
                </tr>
              </thead>
              <tbody>
                {sources.map((source) => (
                  <tr key={source.id}>
                    <td>{weddings.find((wedding) => wedding.id === source.weddingId)?.title ?? source.label}</td>
                    <td>{source.expected}</td>
                    <td>{source.imported}</td>
                    <td>{source.expected - source.imported}</td>
                    <td>{source.missing.length === 0 ? "Aucun" : source.missing.join(", ")}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td>Total</td>
                  <td>{totalExpected}</td>
                  <td>{totalImported}</td>
                  <td>{totalExpected - totalImported}</td>
                  <td />
                </tr>
              </tfoot>
            </table>
            <Link className="galerie-btn" href="/galerie">
              Retour aux galeries
            </Link>
          </section>
        ) : null}
      </div>
    </div>
  );
}
