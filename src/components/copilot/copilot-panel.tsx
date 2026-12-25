"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { COPILOT_ACTIONS, COPILOT_PRO_NOTE, copilotDraftKey, demoCopilotPreview, type CopilotActionId } from "@/lib/domain/copilot";
import { saveCopilotQuoteDraft } from "@/server/actions/copilot";

type Preview = {
  action: CopilotActionId;
  title: string;
  body: string;
  draft?: string;
  amount?: string;
  demo: boolean;
  note: string | null;
  weddingId: string;
};

export function CopilotPanel({
  allowed,
  weddingId,
  vendorUserId = null,
  preview = false,
}: {
  allowed: boolean;
  weddingId: string | null;
  vendorUserId?: string | null;
  preview?: boolean;
}) {
  const path = usePathname() ?? "";
  const router = useRouter();
  const opened = weddingId ?? /^\/mariage\/([^/]+)/.exec(path)?.[1] ?? null;
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Preview | null>(null);

  async function run(action: CopilotActionId) {
    setBusy(true);
    setError(null);
    if (preview) {
      const demo = demoCopilotPreview(action, "Léa & Hugo");
      setResult({ action, ...demo, demo: true, note: "Exemple de démonstration. Aucun modèle n'a été appelé.", weddingId: opened ?? "demo" });
      setBusy(false);
      return;
    }
    if (!opened) {
      setError("Ouvrez un mariage pour utiliser le copilote.");
      setBusy(false);
      return;
    }
    try {
      const response = await fetch("/api/copilot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ weddingId: opened, action }),
      });
      const body = (await response.json()) as Preview & { error?: string; locked?: boolean; note?: string };
      if (body.locked) {
        setError(body.note ?? COPILOT_PRO_NOTE);
        setResult(null);
      } else if (!response.ok || body.error) {
        setError(body.error ?? "Copilote indisponible pour le moment.");
      } else {
        setResult(body);
      }
    } catch {
      setError("Copilote indisponible pour le moment.");
    }
    setBusy(false);
  }

  return (
    <>
      <button
        type="button"
        className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[17px] text-ink"
        aria-label="Copilote"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        ✦
      </button>
      {open ? (
        <div className="fixed inset-0 z-[95] bg-[var(--vow-bg)] text-ink lg:bg-black/40">
          <div className="flex h-full flex-col bg-[var(--vow-bg)] lg:ml-auto lg:w-[400px] lg:border-l lg:border-line">
            <header className="grid h-14 grid-cols-[2.5rem_1fr_2.5rem] items-center px-3 pt-[env(safe-area-inset-top)]">
              <button type="button" className="text-2xl leading-none" aria-label="Fermer le copilote" onClick={() => setOpen(false)}>
                ‹
              </button>
              <p className="text-center text-[17px] font-medium tracking-[-0.01em]">Copilote</p>
              <span />
            </header>
            <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-8">
              {!allowed ? (
                <div className="mt-4 space-y-3">
                  <p className="text-[15px] leading-6">{COPILOT_PRO_NOTE}</p>
                  <Link href="/abonnement" className="inline-flex min-h-11 items-center text-[15px] font-medium underline" onClick={() => setOpen(false)}>
                    Voir l&apos;offre Pro
                  </Link>
                </div>
              ) : (
                <>
                  <p className="mt-3 text-[13px] leading-5 text-muted">Rien n&apos;est envoyé ni enregistré sans votre validation.</p>
                  <div className="mt-4 grid gap-2">
                    {COPILOT_ACTIONS.map((action) => (
                      <button
                        key={action.id}
                        type="button"
                        className="flex min-h-12 items-center rounded-2xl bg-paper px-4 text-left text-[15px] font-medium"
                        disabled={busy}
                        onClick={() => void run(action.id)}
                      >
                        {action.label}
                      </button>
                    ))}
                  </div>
                  {busy ? <p className="mt-4 text-sm text-muted">Un instant…</p> : null}
                  {error ? <p className="mt-4 text-sm leading-6">{error}</p> : null}
                  {result ? (
                    <article className="mt-5 border-t border-line pt-4">
                      <p className="text-[17px] font-medium">{result.title}</p>
                      {result.note ? <p className="mt-1 text-[13px] text-muted">{result.note}</p> : null}
                      <p className="mt-3 whitespace-pre-wrap text-[15px] leading-6">{result.body}</p>
                      {result.action === "reply" && result.draft ? (
                        <button
                          type="button"
                          data-copilot-confirm=""
                          className="mt-4 inline-flex min-h-11 items-center rounded-full px-4 text-sm font-medium"
                          onClick={() => {
                            const vendorId = vendorUserId || result.weddingId;
                            const draft = result.draft ?? "";
                            sessionStorage.setItem(copilotDraftKey(result.weddingId, vendorId), draft);
                            window.dispatchEvent(new CustomEvent("vow-copilot-draft", { detail: { weddingId: result.weddingId, vendorUserId: vendorId, body: draft } }));
                            setOpen(false);
                            router.push(`/mariage/${result.weddingId}/messages`);
                          }}
                        >
                          Valider et relire dans Messages
                        </button>
                      ) : null}
                      {result.action === "quote" ? (
                        preview ? (
                          <button type="button" data-copilot-confirm="" className="mt-4 inline-flex min-h-11 items-center rounded-full px-4 text-sm font-medium">
                            Valider et enregistrer le brouillon
                          </button>
                        ) : (
                          <form action={saveCopilotQuoteDraft} className="mt-4">
                            <input type="hidden" name="confirm" value="yes" />
                            <input type="hidden" name="wedding_id" value={result.weddingId} />
                            <input type="hidden" name="title" value={result.draft ?? result.title} />
                            <input type="hidden" name="amount" value={result.amount || "0"} />
                            <button type="submit" data-copilot-confirm="" className="inline-flex min-h-11 items-center rounded-full px-4 text-sm font-medium">
                              Valider et enregistrer le brouillon
                            </button>
                          </form>
                        )
                      ) : null}
                      {result.action === "messages" || result.action === "todo" ? (
                        <button type="button" className="mt-4 inline-flex min-h-11 items-center rounded-full border border-line px-4 text-sm" onClick={() => setResult(null)}>
                          Valider
                        </button>
                      ) : null}
                    </article>
                  ) : null}
                </>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
