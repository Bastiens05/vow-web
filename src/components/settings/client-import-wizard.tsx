"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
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
import {
  FUNCTION_REQUEST_MAX_BYTES,
  readApiJson,
  requestBodyTooLarge,
  tooHeavyMessage,
} from "@/lib/domain/upload-limits";

type Summary = { created: number; attached: number; skipped: number; quotes: number; quotesSkipped?: number };
type LastImport = { status: string; created_at: string };

export function ClientImportWizard({ lastImport }: { lastImport: LastImport | null }) {
  const router = useRouter();
  const [csv, setCsv] = useState("");
  const [headers, setHeaders] = useState<string[]>([]);
  const [mapping, setMapping] = useState<ColumnMapping>({});
  const [rows, setRows] = useState<ImportPreviewRow[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [step, setStep] = useState<"fichier" | "mapping" | "apercu" | "rapport">("fichier");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [undoMessage, setUndoMessage] = useState<string | null>(null);
  const [last, setLast] = useState<LastImport | null>(lastImport);

  const sample = useMemo(() => parseCsv(csv).rows.slice(0, 3), [csv]);

  async function onFile(file: File | undefined) {
    if (!file) return;
    if (requestBodyTooLarge(file.size, FUNCTION_REQUEST_MAX_BYTES)) {
      setError(tooHeavyMessage());
      setStep("fichier");
      return;
    }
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

  async function send(commit: boolean) {
    const body = JSON.stringify({ csv, mapping, commit });
    if (requestBodyTooLarge(new TextEncoder().encode(body).byteLength, FUNCTION_REQUEST_MAX_BYTES)) {
      setError(tooHeavyMessage());
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/import/clients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
      });
      const payload = await readApiJson<{
        rows?: ImportPreviewRow[];
        summary?: Summary;
        error?: string;
        importedAt?: string;
        status?: string;
      }>(response);
      if (!response.ok || !payload.rows) {
        setError(payload.error || (commit ? "L'import n'a pas abouti." : "L'aperçu n'a pas pu être préparé."));
        return;
      }
      setRows(payload.rows);
      setSummary(payload.summary ?? null);
      setStep(commit ? "rapport" : "apercu");
      if (commit) {
        setLast({ status: payload.status ?? "completed", created_at: payload.importedAt ?? new Date().toISOString() });
        router.refresh();
      }
    } catch {
      setError(commit ? "L'import n'a pas abouti." : "L'aperçu n'a pas pu être préparé.");
    } finally {
      setBusy(false);
    }
  }

  async function undo() {
    setBusy(true);
    try {
      const response = await fetch("/api/import/undo", { method: "POST" });
      const payload = await readApiJson<{ ok?: boolean; error?: string; removedWeddings?: number }>(response);
      setUndoMessage(payload.ok ? `Dernier import annulé. ${payload.removedWeddings ?? 0} mariage(s) créé(s) ont été retirés.` : payload.error || "Annulation impossible.");
      if (payload.ok) {
        setLast((current) => (current ? { ...current, status: "undone" } : current));
        router.refresh();
      }
    } catch {
      setUndoMessage("Annulation impossible.");
    } finally {
      setBusy(false);
    }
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
            <p className="fine" style={{ marginTop: 8 }}>
              Taille max : 4,5 Mo.
            </p>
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
            <button className="btn primary" type="button" disabled={busy} onClick={() => void send(false)} style={{ marginTop: 16 }}>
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
                {summary.skipped > 1 ? "s" : ""} · {summary.quotes} devis créé{summary.quotes > 1 ? "s" : ""}
                {summary.quotesSkipped ? ` · ${summary.quotesSkipped} devis déjà présent${summary.quotesSkipped > 1 ? "s" : ""}` : ""}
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
              <button className="btn primary" type="button" disabled={busy} onClick={() => void send(true)} style={{ marginTop: 16 }}>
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
            {last
              ? `Dernier import : ${last.status === "undone" ? "déjà annulé" : "terminé"} · ${last.created_at.slice(0, 16).replace("T", " ")}`
              : "Aucun import enregistré."}
          </p>
          <button className="btn" type="button" disabled={busy || !last || last.status === "undone"} onClick={() => void undo()}>
            Annuler le dernier import
          </button>
          {undoMessage ? <p className="fine">{undoMessage}</p> : null}
        </section>
      </div>
    </div>
  );
}

export type { ImportField };
