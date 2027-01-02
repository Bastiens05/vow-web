"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  IMPORT_FIELD_LABELS,
  IMPORT_FIELDS,
  guessColumnMapping,
  parseCsv,
  type ColumnMapping,
  type ImportField,
  type ImportPreviewRow,
} from "@/lib/domain/client-import";

type Summary = { created: number; attached: number; skipped: number; quotes: number };

export function ClientImportWizard({ lastImport }: { lastImport: { status: string; created_at: string } | null }) {
  const [csv, setCsv] = useState("");
  const [headers, setHeaders] = useState<string[]>([]);
  const [mapping, setMapping] = useState<ColumnMapping>({});
  const [rows, setRows] = useState<ImportPreviewRow[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [step, setStep] = useState<"fichier" | "mapping" | "apercu" | "rapport">("fichier");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [undoMessage, setUndoMessage] = useState<string | null>(null);

  const sample = useMemo(() => parseCsv(csv).rows.slice(0, 3), [csv]);

  async function onFile(file: File | undefined) {
    if (!file) return;
    const { decodeCsvBytes } = await import("@/lib/domain/client-import");
    const text = decodeCsvBytes(await file.arrayBuffer());
    const parsed = parseCsv(text);
    setCsv(text);
    setHeaders(parsed.headers);
    setMapping(guessColumnMapping(parsed.headers));
    setStep("mapping");
    setError(null);
    setSummary(null);
  }

  async function preview() {
    setBusy(true);
    setError(null);
    const response = await fetch("/api/import/clients", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ csv, mapping, commit: false }),
    });
    const payload = (await response.json()) as { rows?: ImportPreviewRow[]; summary?: Summary; error?: string };
    setBusy(false);
    if (!response.ok || !payload.rows) {
      setError(payload.error || "L'aperçu n'a pas pu être préparé.");
      return;
    }
    setRows(payload.rows);
    setSummary(payload.summary ?? null);
    setStep("apercu");
  }

  async function commit() {
    setBusy(true);
    setError(null);
    const response = await fetch("/api/import/clients", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ csv, mapping, commit: true }),
    });
    const payload = (await response.json()) as { rows?: ImportPreviewRow[]; summary?: Summary; error?: string };
    setBusy(false);
    if (!response.ok || !payload.rows) {
      setError(payload.error || "L'import n'a pas abouti.");
      return;
    }
    setRows(payload.rows);
    setSummary(payload.summary ?? null);
    setStep("rapport");
  }

  async function undo() {
    setBusy(true);
    const response = await fetch("/api/import/undo", { method: "POST" });
    const payload = (await response.json()) as { ok?: boolean; error?: string; removedWeddings?: number };
    setBusy(false);
    setUndoMessage(payload.ok ? `Dernier import annulé. ${payload.removedWeddings ?? 0} mariage(s) créé(s) ont été retirés.` : payload.error || "Annulation impossible.");
  }

  return (
    <div className="mq-reglages">
      <div className="wrap">
        <header className="top">
          <Link className="back" href="/reglages">
            <span className="circle">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M19 12H5M12 19l-7-7 7-7" />
              </svg>
            </span>
            <span>Réglages</span>
          </Link>
        </header>
        <h1>Importer</h1>
        <p className="fine" style={{ marginTop: 12, maxWidth: 640 }}>
          Importez vos clients, mariages et devis depuis un CSV. Un même e-mail et une même date de mariage rattachent la ligne au dossier existant, sans créer de doublon. Aucun e-mail n&apos;est envoyé aux couples importés.
        </p>
        <p className="fine" style={{ marginTop: 8, maxWidth: 640 }}>
          RGPD : vous restez responsable des données importées. Elles servent uniquement à votre activité Ringlink. Le fichier n&apos;est pas conservé après l&apos;aperçu. Les couples pourront demander l&apos;accès ou l&apos;effacement depuis votre politique de confidentialité.
        </p>

        {step === "fichier" ? (
          <section style={{ marginTop: 28 }}>
            <label style={{ display: "grid", gap: 8 }}>
              Fichier CSV
              <input type="file" accept=".csv,text/csv" onChange={(event) => void onFile(event.target.files?.[0])} />
            </label>
            <p className="fine" style={{ marginTop: 16 }}>
              <Link href="/galerie/import">Importer des galeries par lot</Link>
            </p>
          </section>
        ) : null}

        {step === "mapping" ? (
          <section style={{ marginTop: 28 }}>
            <h2>Correspondance des colonnes</h2>
            <div style={{ display: "grid", gap: 12, marginTop: 16 }}>
              {IMPORT_FIELDS.map((field) => (
                <label key={field} style={{ display: "grid", gap: 6 }}>
                  {IMPORT_FIELD_LABELS[field]}
                  <select
                    value={mapping[field] === undefined ? "" : String(mapping[field])}
                    onChange={(event) =>
                      setMapping((current) => ({
                        ...current,
                        [field]: event.target.value === "" ? undefined : Number(event.target.value),
                      }))
                    }
                  >
                    <option value="">Ignorer</option>
                    {headers.map((header, index) => (
                      <option key={`${header}-${index}`} value={index}>
                        {header}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
            {sample.length > 0 ? <p className="fine">Aperçu brut : {sample.map((line) => line.slice(0, 3).join(" · ")).join(" / ")}</p> : null}
            <button className="btn primary" type="button" disabled={busy} onClick={() => void preview()} style={{ marginTop: 16 }}>
              Voir l&apos;aperçu
            </button>
          </section>
        ) : null}

        {step === "apercu" || step === "rapport" ? (
          <section style={{ marginTop: 28 }}>
            <h2>{step === "rapport" ? "Rapport d'import" : "Aperçu"}</h2>
            {summary ? (
              <p className="fine">
                {summary.created} créé{summary.created > 1 ? "s" : ""} · {summary.attached} rattaché{summary.attached > 1 ? "s" : ""} · {summary.skipped} ignoré
                {summary.skipped > 1 ? "s" : ""} · {summary.quotes} devis
              </p>
            ) : null}
            <table style={{ width: "100%", marginTop: 16, borderCollapse: "collapse" }}>
              <thead>
                <tr>
                  <th align="left">Ligne</th>
                  <th align="left">Couple</th>
                  <th align="left">Date</th>
                  <th align="left">Action</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.line}>
                    <td>{row.line}</td>
                    <td>
                      {row.partnerOne} & {row.partnerTwo}
                    </td>
                    <td>{row.weddingDate ?? "—"}</td>
                    <td>{row.error ? row.error : row.action === "attach" ? "Rattacher" : row.action === "create" ? "Créer" : "Ignorer"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {step === "apercu" ? (
              <button className="btn primary" type="button" disabled={busy} onClick={() => void commit()} style={{ marginTop: 16 }}>
                Importer sans envoyer d&apos;e-mail
              </button>
            ) : (
              <p className="fine" style={{ marginTop: 16 }}>
                Aucun e-mail n&apos;a été envoyé aux couples.
              </p>
            )}
          </section>
        ) : null}

        {error ? <p style={{ marginTop: 16 }}>{error}</p> : null}

        <section style={{ marginTop: 36 }}>
          <h2>Annuler le dernier import</h2>
          <p className="fine">
            {lastImport
              ? `Dernier import : ${lastImport.status === "undone" ? "déjà annulé" : "terminé"} · ${lastImport.created_at.slice(0, 16).replace("T", " ")}`
              : "Aucun import enregistré."}
          </p>
          <button className="btn" type="button" disabled={busy || !lastImport || lastImport.status === "undone"} onClick={() => void undo()}>
            Annuler le dernier import
          </button>
          {undoMessage ? <p className="fine">{undoMessage}</p> : null}
        </section>
      </div>
    </div>
  );
}

export type { ImportField };
