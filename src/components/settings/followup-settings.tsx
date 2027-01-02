"use client";

import { useMemo, useState } from "react";
import { FOLLOWUP_LABELS, followupPreview, type FollowupSetting } from "@/lib/domain/followups";

export function FollowupSettings({ initial }: { initial: FollowupSetting[] }) {
  const [rows, setRows] = useState(initial);
  const [confirm, setConfirm] = useState<Record<string, boolean>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(rows[0]?.kind ?? null);

  const current = useMemo(() => rows.find((row) => row.kind === open) ?? rows[0], [open, rows]);

  async function save(row: FollowupSetting) {
    const response = await fetch("/api/relances", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: row.kind,
        enabled: row.enabled,
        delayDays: row.delayDays,
        subject: row.subject,
        body: row.body,
        confirmSend: Boolean(confirm[row.kind]),
      }),
    });
    const payload = (await response.json()) as { error?: string; success?: string };
    setMessage(payload.error || payload.success || null);
  }

  return (
    <div className="mq-reglages">
      <div className="wrap">
        <header className="top">
          <a className="back" href="/reglages">
            <span className="circle">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M19 12H5M12 19l-7-7 7-7" />
              </svg>
            </span>
            <span>Réglages</span>
          </a>
        </header>
        <h1>Relances automatiques</h1>
        <p className="fine" style={{ marginTop: 12, maxWidth: 640 }}>
          Toutes les relances sont éteintes. Un e-mail ne part qu&apos;après votre activation et votre validation explicite. Chaque envoi est unique et apparaît dans la fiche mariage.
        </p>
        <div style={{ display: "grid", gap: 16, marginTop: 28 }}>
          {rows.map((row) => (
            <article key={row.kind} style={{ borderTop: "1px solid rgba(31,42,34,.1)", paddingTop: 16 }}>
              <button type="button" className="btn ghost" onClick={() => setOpen(row.kind)}>
                {FOLLOWUP_LABELS[row.kind]} · {row.enabled ? "Activée" : "Éteinte"}
              </button>
              {current?.kind === row.kind ? (
                <div style={{ display: "grid", gap: 12, marginTop: 12 }}>
                  <label style={{ display: "grid", gap: 6 }}>
                    Délai (jours)
                    <input
                      type="number"
                      min={0}
                      max={90}
                      value={row.delayDays}
                      onChange={(event) =>
                        setRows((list) => list.map((item) => (item.kind === row.kind ? { ...item, delayDays: Number(event.target.value) } : item)))
                      }
                    />
                  </label>
                  <label style={{ display: "grid", gap: 6 }}>
                    Objet
                    <input
                      value={row.subject}
                      onChange={(event) =>
                        setRows((list) => list.map((item) => (item.kind === row.kind ? { ...item, subject: event.target.value } : item)))
                      }
                    />
                  </label>
                  <label style={{ display: "grid", gap: 6 }}>
                    Texte
                    <textarea
                      rows={4}
                      value={row.body}
                      onChange={(event) =>
                        setRows((list) => list.map((item) => (item.kind === row.kind ? { ...item, body: event.target.value } : item)))
                      }
                    />
                  </label>
                  <p className="fine">
                    Aperçu · {followupPreview(row).subject}
                    <br />
                    {followupPreview(row).body}
                  </p>
                  <label>
                    <input
                      type="checkbox"
                      checked={row.enabled}
                      onChange={(event) =>
                        setRows((list) => list.map((item) => (item.kind === row.kind ? { ...item, enabled: event.target.checked } : item)))
                      }
                    />{" "}
                    Activer cette relance
                  </label>
                  {row.enabled ? (
                    <label>
                      <input
                        type="checkbox"
                        checked={Boolean(confirm[row.kind])}
                        onChange={(event) => setConfirm((currentConfirm) => ({ ...currentConfirm, [row.kind]: event.target.checked }))}
                      />{" "}
                      Je valide l&apos;envoi de cette relance aux couples concernés.
                    </label>
                  ) : null}
                  <button type="button" className="btn primary" onClick={() => void save(row)}>
                    Enregistrer
                  </button>
                </div>
              ) : null}
            </article>
          ))}
        </div>
        {message ? <p style={{ marginTop: 16 }}>{message}</p> : null}
      </div>
    </div>
  );
}
