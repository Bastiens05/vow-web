"use client";

import { useEffect, useMemo, useState, type Dispatch, type SetStateAction } from "react";
import { SwipeRow } from "@/components/ui/swipe-row";
import { UndoToast, useUndoable } from "@/components/ui/undo-toast";
import { removeBudgetLine, saveBudgetLine, saveBudgetTotal } from "@/server/actions/budget";
import { budgetBalance, shownPaidCents } from "@/lib/domain/budget-commit";
import { formatBudgetEuros } from "@/lib/domain/money";

export type BudgetRow = {
  key: string;
  id: string | null;
  label: string;
  trade: string;
  euros: number;
  paid: boolean;
  paidCents?: number;
  vendorUserId: string | null;
};

const SPLIT = [
  { label: "Lieu et traiteur", percent: 45 },
  { label: "Photo", percent: 10 },
  { label: "Vidéo", percent: 7 },
  { label: "DJ et musique", percent: 6 },
  { label: "Tenues", percent: 8 },
  { label: "Fleurs et décoration", percent: 8 },
  { label: "Alliances", percent: 5 },
  { label: "Divers", percent: 11 },
];

const EXTRAS = ["Tenues", "Fleurs et décoration", "Alliances", "Faire-part", "Cérémonie"];

export function BudgetBoard({
  weddingId,
  totalCents,
  rows,
  linesOnly = false,
}: {
  weddingId: string;
  totalCents: number;
  rows: BudgetRow[];
  linesOnly?: boolean;
}) {
  const [total, setTotal] = useState(totalCents ? String(totalCents / 100) : "");
  const [totalFocused, setTotalFocused] = useState(false);
  const [lines, setLines] = useState(rows);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [note, setNote] = useState("");

  useEffect(() => {
    const euros = Number(total.replace(",", "."));
    if (!Number.isFinite(euros)) return;
    if (Math.round(euros * 100) === totalCents && total !== "") return;
    const handle = window.setTimeout(() => {
      void saveBudgetTotal(weddingId, euros).then((result) => setNote(result.error ?? "Enregistré"));
    }, 500);
    return () => window.clearTimeout(handle);
  }, [total, totalCents, weddingId]);

  const cents = Math.round((Number(total.replace(",", ".")) || 0) * 100);
  const engaged = lines.reduce((sum, line) => sum + Math.round(line.euros * 100), 0);
  const paid = lines.reduce(
    (sum, line) =>
      sum +
      shownPaidCents({
        amountCents: Math.round(line.euros * 100),
        paymentCents: line.paidCents ?? 0,
        markedPaid: line.paid,
      }),
    0,
  );
  const balance = budgetBalance({ budgetCents: cents, engagedCents: engaged, paidCents: paid });
  const ratio = cents > 0 ? Math.min(1, engaged / cents) : 0;

  const labels = useMemo(() => new Set(lines.map((line) => line.label)), [lines]);
  const removed = useUndoable<BudgetRow>((line) => {
    if (line.id) void removeBudgetLine(weddingId, line.id).then((result) => setNote(result.error ?? ""));
  });
  const paidUndo = useUndoable<{ key: string; paid: boolean; previous: boolean }>((action) => {
    const row = lines.find((line) => line.key === action.key);
    if (row) void persist({ ...row, paid: action.paid });
  });
  const shown = lines.filter((line) => line.key !== removed.item?.key);

  async function persist(next: BudgetRow) {
    const result = await saveBudgetLine(weddingId, {
      id: next.id ?? undefined,
      label: next.label,
      euros: next.euros,
      paid: next.paid,
      vendorUserId: next.vendorUserId,
    });
    setNote(result.error ?? "Enregistré");
    if (result.id && !next.id) {
      setLines((current) => current.map((line) => (line.key === next.key ? { ...line, id: result.id ?? null } : line)));
    }
  }

  function update(key: string, patch: Partial<BudgetRow>, save = true) {
    setLines((current) => {
      const next = current.map((line) => (line.key === key ? { ...line, ...patch } : line));
      const row = next.find((line) => line.key === key);
      if (save && row) void persist(row);
      return next;
    });
  }

  async function suggest() {
    if (cents <= 0) {
      setNote("Indiquez d'abord le budget global.");
      return;
    }
    let used = 0;
    const created: BudgetRow[] = SPLIT.map((part, index) => {
      const amount = index === SPLIT.length - 1 ? cents - used : Math.round((cents * part.percent) / 100);
      used += amount;
      const existing = lines.find((line) => line.label === part.label);
      return {
        key: existing?.key ?? part.label,
        id: existing?.id ?? null,
        label: part.label,
        trade: `${part.percent} %`,
        euros: amount / 100,
        paid: existing?.paid ?? false,
        vendorUserId: existing?.vendorUserId ?? null,
      };
    });
    setLines(created);
    for (const line of created) await persist(line);
  }

  return (
    <div className="grid min-w-0 max-w-full gap-4">
      {linesOnly ? null : <section className="min-w-0 rounded-3xl border border-line bg-paper p-5">
        <label className="block text-sm text-muted" htmlFor="budget-total">
          Budget global
        </label>
        <input
          id="budget-total"
          inputMode="decimal"
          value={totalFocused ? total : cents > 0 ? formatBudgetEuros(cents) : ""}
          onFocus={() => {
            setTotalFocused(true);
            setTotal(cents > 0 ? String(cents / 100) : "");
          }}
          onBlur={() => setTotalFocused(false)}
          onChange={(event) => setTotal(event.target.value)}
          placeholder="0"
          className="mt-1 w-full min-w-0 bg-transparent text-5xl font-semibold tracking-tight outline-none"
        />
        <div className="mt-4 flex items-center gap-4">
          <Ring ratio={ratio} />
          <div className="text-sm">
            <p>Engagé {formatBudgetEuros(engaged)}</p>
            <p className="text-muted">{balance.label} {formatBudgetEuros(balance.cents)}</p>
            <p className="text-muted">Payé {formatBudgetEuros(paid)}</p>
          </div>
        </div>
        {note ? <p className="mt-3 text-xs text-muted">{note}</p> : null}
      </section>}
      {linesOnly ? <div className="flex min-w-0 max-w-full gap-2 overflow-x-auto pb-1">
        <button type="button" className="min-h-11 shrink-0 rounded-full border border-line px-3 text-sm" onClick={() => void suggest()}>
          Répartition suggérée
        </button>
        {EXTRAS.filter((label) => !labels.has(label)).map((label) => (
          <button
            key={label}
            type="button"
            className="min-h-11 shrink-0 rounded-full border border-line px-3 text-sm"
            onClick={() =>
              setLines((current) => [
                ...current,
                { key: `${label}-${current.length}`, id: null, label, trade: "", euros: 0, paid: false, vendorUserId: null },
              ])
            }
          >
            + {label}
          </button>
        ))}
      </div> : null}
      <ul className="grid gap-2">
        {shown.map((line) => (
          <li key={line.key}>
            {line.id ? (
              <SwipeRow
                label={line.label}
                paid={paidUndo.item?.key === line.key ? paidUndo.item.paid : line.paid}
                onPaid={() => {
                  const previous = paidUndo.item?.key === line.key ? paidUndo.item.previous : line.paid;
                  const next = !(paidUndo.item?.key === line.key ? paidUndo.item.paid : line.paid);
                  update(line.key, { paid: next }, false);
                  if (next === previous) {
                    paidUndo.cancel();
                    return;
                  }
                  if (paidUndo.item) paidUndo.cancel();
                  paidUndo.arm({ key: line.key, paid: next, previous });
                }}
                onDelete={() => {
                  const pendingPaid = paidUndo.item?.key === line.key ? paidUndo.item : null;
                  if (pendingPaid) paidUndo.cancel();
                  const snapshot = pendingPaid ? { ...line, paid: pendingPaid.previous } : line;
                  setLines((current) => current.filter((item) => item.key !== snapshot.key));
                  removed.arm(snapshot);
                }}
              >
                <LineBody line={line} drafts={drafts} setDrafts={setDrafts} update={update} persist={persist} setLines={setLines} />
              </SwipeRow>
            ) : (
              <div className="rounded-2xl border border-line bg-paper px-3 py-2">
                <LineBody line={line} drafts={drafts} setDrafts={setDrafts} update={update} persist={persist} setLines={setLines} />
              </div>
            )}
          </li>
        ))}
      </ul>
      {removed.item ? (
        <UndoToast
          message="Ligne supprimée"
          onUndo={() => {
            const line = removed.item;
            removed.cancel();
            if (!line) return;
            setLines((current) => (current.some((item) => item.key === line.key) ? current : [...current, line]));
          }}
        />
      ) : paidUndo.item ? (
        <UndoToast
          message={paidUndo.item.paid ? "Payé" : "À payer"}
          onUndo={() => {
            const action = paidUndo.item;
            paidUndo.cancel();
            if (action) update(action.key, { paid: action.previous }, false);
          }}
        />
      ) : null}
    </div>
  );
}

function LineBody({
  line,
  drafts,
  setDrafts,
  update,
  persist,
  setLines,
}: {
  line: BudgetRow;
  drafts: Record<string, string>;
  setDrafts: Dispatch<SetStateAction<Record<string, string>>>;
  update: (key: string, patch: Partial<BudgetRow>, save?: boolean) => void;
  persist: (next: BudgetRow) => Promise<void>;
  setLines: Dispatch<SetStateAction<BudgetRow[]>>;
}) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">{line.label}</span>
        {line.trade ? <span className="block truncate text-xs text-muted">{line.trade}{line.paid ? " · payé" : ""}</span> : line.paid ? <span className="block text-xs text-muted">Payé</span> : null}
      </span>
      <input
        inputMode="decimal"
        aria-label={`Montant ${line.label}`}
        value={drafts[line.key] ?? formatBudgetEuros(Math.round(line.euros * 100))}
        onFocus={() => setDrafts((current) => ({ ...current, [line.key]: String(line.euros) }))}
        onChange={(event) => {
          const raw = event.target.value;
          setDrafts((current) => ({ ...current, [line.key]: raw }));
          update(line.key, { euros: readEuros(raw) }, false);
        }}
        onBlur={(event) => {
          const euros = readEuros(event.currentTarget.value);
          const next = { ...line, euros };
          setLines((current) => current.map((item) => (item.key === line.key ? next : item)));
          setDrafts((current) => {
            const copy = { ...current };
            delete copy[line.key];
            return copy;
          });
          void persist(next);
        }}
        className="w-28 shrink-0 bg-transparent text-right text-sm outline-none"
      />
    </div>
  );
}

function readEuros(value: string): number {
  const cleaned = value.replace(/[\s\u00a0\u202f€]/g, "").replace(",", ".");
  const amount = Number(cleaned);
  return Number.isFinite(amount) && amount >= 0 ? amount : 0;
}

function Ring({ ratio }: { ratio: number }) {
  const radius = 28;
  const circ = 2 * Math.PI * radius;
  return (
    <svg width="72" height="72" viewBox="0 0 72 72" aria-hidden>
      <circle cx="36" cy="36" r={radius} fill="none" stroke="var(--vow-line)" strokeWidth="6" />
      <circle
        cx="36"
        cy="36"
        r={radius}
        fill="none"
        stroke="var(--vow-ink)"
        strokeWidth="6"
        strokeDasharray={`${circ * ratio} ${circ}`}
        strokeLinecap="round"
        transform="rotate(-90 36 36)"
      />
    </svg>
  );
}
