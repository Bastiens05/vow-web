"use client";

import { useActionState, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { SavedMark, useDebouncedSubmit } from "@/components/ui/autosave";
import { formatLongDate } from "@/lib/domain/format";
import { addDays, retroPeriod, retroProgress, type RetroPeriod } from "@/lib/domain/retro";
import { addRetroTask, removeRetroTask, toggleRetroTask, updateRetroTask, type RetroTask } from "@/server/actions/retro";

const PERIODS: { id: RetroPeriod; label: string }[] = [
  { id: "late", label: "En retard" },
  { id: "week", label: "Cette semaine" },
  { id: "month", label: "Ce mois-ci" },
  { id: "later", label: "Plus tard" },
  { id: "done", label: "Fait" },
];

export function RetroBoard({ weddingId, tasks, today, pending }: { weddingId: string; tasks: RetroTask[]; today: string; pending: boolean }) {
  const progress = retroProgress(tasks);
  const percent = progress.total === 0 ? 0 : Math.round((progress.done / progress.total) * 100);
  const [adding, add, addPending] = useActionState(addRetroTask, {});
  return (
    <div className="min-w-0">
      <p className="text-sm text-muted">
        {progress.done} sur {progress.total}
      </p>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line" aria-hidden>
        <div className="h-full bg-ink" style={{ width: `${percent}%` }} />
      </div>
      {pending ? <p className="mt-4 text-sm text-muted">Le rétroplanning sera enregistré dès que la base aura été mise à jour.</p> : null}
      <div className="mt-6 grid gap-6">
        {PERIODS.map((period) => {
          const rows = tasks.filter((task) => retroPeriod(task.dueOn, task.done, today) === period.id);
          if (rows.length === 0) return null;
          return (
            <section key={period.id} className="min-w-0">
              <h2 className={`text-sm font-semibold ${period.id === "late" ? "text-danger" : "text-ink"}`}>{period.label}</h2>
              <ul className="mt-2 grid gap-2">
                {rows.map((task) => (
                  <TaskRow key={task.id} weddingId={weddingId} task={task} late={period.id === "late"} />
                ))}
              </ul>
            </section>
          );
        })}
      </div>
      <form action={add} className="mt-8 grid min-w-0 gap-3">
        <h2 className="text-sm font-semibold">Ajouter une tâche</h2>
        <input type="hidden" name="wedding_id" value={weddingId} />
        <input name="title" required minLength={2} maxLength={160} placeholder="Titre" aria-label="Titre" className="w-full min-w-0 rounded-2xl border border-line bg-paper px-3 py-3 text-base" />
        <input name="due_on" type="date" required defaultValue={addDays(today, 7)} aria-label="Date" className="w-full min-w-0 rounded-2xl border border-line bg-paper px-3 py-3 text-base" />
        {adding.error ? <Alert>{adding.error}</Alert> : null}
        {adding.success ? <Alert tone="success">{adding.success}</Alert> : null}
        <Button type="submit" disabled={addPending} className="w-fit">
          {addPending ? "Ajout…" : "Ajouter"}
        </Button>
      </form>
    </div>
  );
}

function TaskRow({ weddingId, task, late }: { weddingId: string; task: RetroTask; late: boolean }) {
  const [editing, setEditing] = useState(false);
  const [state, save, pending] = useActionState(updateRetroTask, {});
  const { form, schedule } = useDebouncedSubmit();
  return (
    <li className={`min-w-0 rounded-2xl border bg-paper px-3 py-3 ${late ? "border-danger/40" : "border-line"}`}>
      <div className="flex min-w-0 items-start gap-3">
        <form action={toggleRetroTask}>
          <input type="hidden" name="wedding_id" value={weddingId} />
          <input type="hidden" name="id" value={task.id} />
          <input type="hidden" name="done" value={task.done ? "true" : "false"} />
          <button
            type="submit"
            aria-pressed={task.done}
            aria-label={task.done ? `Marquer à faire : ${task.title}` : `Marquer fait : ${task.title}`}
            className={`mt-0.5 h-6 w-6 rounded-full border ${task.done ? "border-ink bg-ink" : "border-line bg-paper"}`}
          />
        </form>
        <div className="min-w-0 flex-1">
          {editing ? (
            <form ref={form} action={save} onChange={() => schedule()} className="grid gap-2">
              <input type="hidden" name="wedding_id" value={weddingId} />
              <input type="hidden" name="id" value={task.id} />
              <input name="title" required minLength={2} maxLength={160} defaultValue={task.title} aria-label="Titre" className="w-full min-w-0 rounded-2xl border border-line px-3 py-2 text-base" />
              <input name="due_on" type="date" required defaultValue={task.dueOn} aria-label="Date" className="w-full min-w-0 rounded-2xl border border-line px-3 py-2 text-base" />
              {state.error ? <Alert>{state.error}</Alert> : null}
              <SavedMark text={pending ? "Enregistrement…" : state.success ? "Enregistré" : ""} />
              <Button type="button" variant="ghost" onClick={() => setEditing(false)}>
                Fermer
              </Button>
            </form>
          ) : (
            <>
              <p className={`break-words ${task.done ? "text-muted line-through" : "text-ink"}`}>{task.title}</p>
              <p className={`mt-1 text-sm ${late ? "text-danger" : "text-muted"}`}>{formatLongDate(task.dueOn)}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Button type="button" variant="ghost" onClick={() => setEditing(true)}>
                  Modifier
                </Button>
                <form action={removeRetroTask}>
                  <input type="hidden" name="wedding_id" value={weddingId} />
                  <input type="hidden" name="id" value={task.id} />
                  <input type="hidden" name="sourced" value={task.sourceKey ? "true" : "false"} />
                  <Button type="submit" variant="ghost">
                    Supprimer
                  </Button>
                </form>
              </div>
            </>
          )}
        </div>
      </div>
    </li>
  );
}
