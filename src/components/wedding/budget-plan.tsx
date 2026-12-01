"use client";

import { useActionState, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { SavedMark, useDebouncedSubmit } from "@/components/ui/autosave";
import { Field, TextInput, fieldClass } from "@/components/ui/field";
import {
  budgetSnapshot,
  commitmentCents,
  openDues,
  paidDepositCents,
  remainingCents,
  type BudgetPostView,
} from "@/lib/domain/budget-posts";
import { formatLongDate } from "@/lib/domain/format";
import { formatBudgetEuros } from "@/lib/domain/money";
import { SwipeRow } from "@/components/ui/swipe-row";
import { addBudgetDeposit, addBudgetPost, markPostPaid, removeBudgetDeposit, removeBudgetPost, restoreBudgetPost, saveBudgetPost } from "@/server/actions/budget-posts";

export function BudgetPlanBoard({
  weddingId,
  posts,
  suggestions,
}: {
  weddingId: string;
  posts: BudgetPostView[];
  suggestions: { category: string; label: string }[];
}) {
  const router = useRouter();
  const snapshot = budgetSnapshot(posts);
  const dues = openDues(posts);
  const [undo, setUndo] = useState<BudgetPostView | null>(null);
  return (
    <div className="grid min-w-0 max-w-full gap-4">
      <section className="min-w-0 rounded-3xl border border-line bg-paper p-5" aria-labelledby="budget-progress">
        <h2 id="budget-progress" className="text-lg font-semibold tracking-tight">
          Ensemble
        </h2>
        <dl className="mt-4 grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 sm:grid-cols-4">
          <Figure label="Prévu" cents={snapshot.plannedCents} />
          <Figure label="Réel" cents={snapshot.actualCents} />
          <Figure label="Acomptes versés" cents={snapshot.paidCents} />
          <Figure label="Reste à payer" cents={snapshot.remainingCents} />
        </dl>
        <div
          className="mt-5 h-2 overflow-hidden rounded-full bg-mist"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={snapshot.percent}
          aria-label="Part des acomptes versés"
        >
          <div className="h-full bg-ink" style={{ width: `${snapshot.percent}%` }} />
        </div>
        <p className="mt-2 text-sm text-muted">
          {snapshot.percent} % versés. Le réel remplace le prévu dès qu&apos;il est saisi.
        </p>
        {dues.length > 0 ? (
          <div className="mt-4">
            <h3 className="text-sm font-medium">Échéances</h3>
            <ul className="mt-2 grid gap-1">
              {dues.map((due) => (
                <li key={`${due.postId}-${due.dueOn}-${due.amountCents}`} className="flex min-w-0 flex-wrap justify-between gap-2 text-sm">
                  <span className="min-w-0 break-words">
                    {due.label} · {formatLongDate(due.dueOn)}
                  </span>
                  <span>{formatBudgetEuros(due.amountCents)}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="mt-4 text-sm text-muted">Aucune échéance ouverte.</p>
        )}
      </section>
      {suggestions.length > 0 ? (
        <div className="flex min-w-0 flex-wrap gap-2">
          {suggestions.map((suggestion) => (
            <AddTrade key={suggestion.category} weddingId={weddingId} category={suggestion.category} label={suggestion.label} />
          ))}
        </div>
      ) : null}
      <ul className="grid min-w-0 gap-3">
        {posts.map((post) => (
          <li key={postKey(post)}>
            <PostCard weddingId={weddingId} post={post} onRemoved={setUndo} />
          </li>
        ))}
      </ul>
      {posts.length === 0 ? <p className="text-sm text-muted">Ajoutez un poste, ou invitez un prestataire pour le préremplir.</p> : null}
      <AddCustom weddingId={weddingId} />
      {undo ? (
        <div className="fixed inset-x-4 bottom-24 z-50 flex items-center justify-between gap-3 rounded-2xl bg-ink px-4 py-3 text-sm text-ivory md:bottom-8 md:left-auto md:right-8 md:w-96" role="status">
          <p>Poste supprimé</p>
          <button
            type="button"
            className="min-h-11"
            onClick={() => {
              const snapshot = undo;
              setUndo(null);
              void restoreBudgetPost(weddingId, snapshot).then(() => router.refresh());
            }}
          >
            Annuler
          </button>
        </div>
      ) : null}
    </div>
  );
}

function Figure({ label, cents }: { label: string; cents: number }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-1 break-words text-lg font-semibold tracking-tight">{formatBudgetEuros(cents)}</dd>
    </div>
  );
}

function postKey(post: BudgetPostView) {
  return [
    post.id,
    post.label,
    post.plannedCents,
    post.actualCents,
    post.deposits.map((deposit) => `${deposit.id}:${deposit.amountCents}:${deposit.dueOn}:${deposit.paidOn}`).join(","),
  ].join("|");
}

function PostCard({ weddingId, post, onRemoved }: { weddingId: string; post: BudgetPostView; onRemoved: (post: BudgetPostView) => void }) {
  const router = useRouter();
  const [label, setLabel] = useState(post.label);
  const [planned, setPlanned] = useState(String(post.plannedCents / 100));
  const [actual, setActual] = useState(String(post.actualCents / 100));
  const [note, setNote] = useState("");
  const paid = paidDepositCents(post.deposits);
  const rest = remainingCents(post);

  async function persist(next: { label: string; planned: string; actual: string }) {
    const result = await saveBudgetPost(weddingId, {
      id: post.id,
      label: next.label,
      plannedEuros: next.planned,
      actualEuros: next.actual,
    });
    setNote(result.error ?? "Enregistré");
    if (!result.error) router.refresh();
  }

  const settled = rest === 0 && (post.plannedCents > 0 || post.actualCents > 0 || paid > 0);
  return (
    <SwipeRow
      label={post.label}
      paid={settled}
      onPaid={() => {
        void markPostPaid(weddingId, post.id, !settled).then((result) => {
          setNote(result.error ?? "");
          if (!result.error) router.refresh();
        });
      }}
      onDelete={() => {
        void removeBudgetPost(weddingId, post.id).then((result) => {
          setNote(result.error ?? "");
          if (!result.error) onRemoved(post);
        });
      }}
    >
      <p className="truncate text-sm font-medium">{post.label}</p>
      <p className="truncate text-xs text-muted">
        {formatBudgetEuros(commitmentCents(post))}
        {settled ? " · payé" : paid > 0 ? ` · versé ${formatBudgetEuros(paid)}` : ""}
      </p>
      <details className="mt-2">
        <summary className="cursor-pointer text-xs text-muted">Modifier</summary>
        <div className="mt-3 grid min-w-0 gap-3">
        <Field label="Poste">
          <TextInput
            value={label}
            onChange={(event) => setLabel(event.target.value)}
            onBlur={() => void persist({ label, planned, actual })}
            maxLength={80}
          />
        </Field>
        <div className="grid min-w-0 gap-3 sm:grid-cols-2">
          <Field label="Montant prévu">
            <TextInput
              inputMode="decimal"
              value={planned}
              onChange={(event) => setPlanned(event.target.value)}
              onBlur={() => void persist({ label, planned, actual })}
              aria-label={`Montant prévu ${post.label}`}
            />
          </Field>
          <Field label="Montant réel">
            <TextInput
              inputMode="decimal"
              value={actual}
              onChange={(event) => setActual(event.target.value)}
              onBlur={() => void persist({ label, planned, actual })}
              aria-label={`Montant réel ${post.label}`}
            />
          </Field>
        </div>
        <p className="text-sm text-muted">
          Engagé {formatBudgetEuros(commitmentCents(post))} · versé {formatBudgetEuros(paid)} · reste {formatBudgetEuros(rest)}
        </p>
        {note && note !== "Enregistré" ? <Alert>{note}</Alert> : null}
        <SavedMark text={note === "Enregistré" ? "Enregistré" : ""} />
        <h3 className="text-sm font-medium">Acomptes</h3>
        {post.deposits.length === 0 ? <p className="text-sm text-muted">Aucun acompte.</p> : null}
        <ul className="grid gap-2">
          {post.deposits.map((deposit) => (
            <li key={deposit.id} className="flex min-w-0 flex-col gap-2 rounded-2xl border border-line px-3 py-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="min-w-0 break-words text-sm">
                {formatBudgetEuros(deposit.amountCents)}
                {deposit.dueOn ? ` · échéance ${formatLongDate(deposit.dueOn)}` : ""}
                {deposit.paidOn ? ` · versé le ${formatLongDate(deposit.paidOn)}` : " · à verser"}
              </p>
              <button
                type="button"
                className="min-h-11 self-start text-xs text-muted"
                onClick={() =>
                  void removeBudgetDeposit(weddingId, deposit.id).then((result) => {
                    setNote(result.error ?? "");
                    if (!result.error) router.refresh();
                  })
                }
              >
                Retirer l&apos;acompte
              </button>
            </li>
          ))}
        </ul>
        <DepositForm weddingId={weddingId} postId={post.id} label={post.label} />
        </div>
      </details>
    </SwipeRow>
  );
}

function DepositForm({ weddingId, postId, label }: { weddingId: string; postId: string; label: string }) {
  const router = useRouter();
  const { form, schedule } = useDebouncedSubmit();
  const sent = useRef("");
  const [state, formAction, pending] = useActionState(
    async (_prev: { error?: string; success?: string }, formData: FormData) => {
      const result = await addBudgetDeposit(weddingId, {
        postId,
        euros: String(formData.get("euros") ?? ""),
        dueOn: String(formData.get("due_on") ?? ""),
        paid: formData.get("paid") === "on",
      });
      if (!result.error) router.refresh();
      return result;
    },
    {},
  );
  return (
    <form
      ref={form}
      action={formAction}
      className="grid min-w-0 gap-3 border-t border-line pt-3 sm:grid-cols-2"
      onBlur={(event) => {
        if (event.currentTarget.contains(event.relatedTarget)) return;
        const data = new FormData(event.currentTarget);
        const key = `${data.get("euros")}|${data.get("due_on")}|${data.get("paid") ?? ""}`;
        if (!String(data.get("euros") ?? "").trim() || key === sent.current) return;
        sent.current = key;
        schedule();
      }}
    >
      <Field label={`Acompte pour ${label}`}>
        <TextInput name="euros" inputMode="decimal" required placeholder="0" />
      </Field>
      <Field label="Échéance">
        <input type="date" name="due_on" className={fieldClass} />
      </Field>
      <label className="flex min-h-11 items-center gap-2 text-sm sm:col-span-2">
        <input type="checkbox" name="paid" className="h-4 w-4 accent-ink" />
        Déjà versé
      </label>
      {state.error ? (
        <div className="sm:col-span-2">
          <Alert>{state.error}</Alert>
        </div>
      ) : null}
      <div className="sm:col-span-2">
        <SavedMark text={pending ? "Enregistrement…" : state.success ? "Enregistré" : ""} />
      </div>
    </form>
  );
}

function AddTrade({ weddingId, category, label }: { weddingId: string; category: string; label: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      className="min-h-11 rounded-full border border-line px-3 text-sm"
      onClick={() => void addBudgetPost(weddingId, { category, label }).then(() => router.refresh())}
    >
      + {label}
    </button>
  );
}

function AddCustom({ weddingId }: { weddingId: string }) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(async (_prev: { error?: string }, formData: FormData) => {
    const result = await addBudgetPost(weddingId, { label: String(formData.get("label") ?? "") });
    if (!result.error) router.refresh();
    return result;
  }, {});
  return (
    <form action={formAction} className="grid min-w-0 scroll-mb-28 gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
      <Field label="Autre poste">
        <TextInput name="label" placeholder="Alliances" maxLength={80} required />
      </Field>
      <Button type="submit" variant="secondary" disabled={pending}>
        {pending ? "Ajout…" : "Ajouter"}
      </Button>
      {state.error ? <Alert>{state.error}</Alert> : null}
    </form>
  );
}
