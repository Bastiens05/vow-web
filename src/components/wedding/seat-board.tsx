"use client";

import { useRef, useState, type PointerEvent } from "react";
import { useRouter } from "next/navigation";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, SelectInput, TextInput, fieldClass } from "@/components/ui/field";
import { allergenLabel, dietLabel, type Allergen, type Diet } from "@/lib/domain/diets";
import { canPlaceGuest, seatedAt, shapeLabel, tableIsFull, unseated, type TableShape } from "@/lib/domain/seating";
import { assignSeat, removeTable, updateTable } from "@/server/actions/suite";

export type SeatGuest = {
  id: string;
  fullName: string;
  tableId: string | null;
  diet: Diet | null;
  allergens: Allergen[];
};

export type SeatTable = {
  id: string;
  name: string;
  capacity: number;
  shape: TableShape;
};

export function SeatBoard({
  weddingId,
  guests,
  tables,
  editable,
  showDiets,
  shapesReady,
}: {
  weddingId: string;
  guests: SeatGuest[];
  tables: SeatTable[];
  editable: boolean;
  showDiets: boolean;
  shapesReady: boolean;
}) {
  const router = useRouter();
  const stamp = guests.map((guest) => `${guest.id}:${guest.tableId ?? ""}`).join("|");
  const [pendingMove, setPendingMove] = useState<{ stamp: string; guestId: string; tableId: string | null } | null>(null);
  const [problem, setProblem] = useState("");
  const [drag, setDrag] = useState<{ guestId: string; x: number; y: number; over: string | null } | null>(null);
  const dragId = useRef<string | null>(null);
  const live =
    pendingMove && pendingMove.stamp === stamp
      ? guests.map((guest) => (guest.id === pendingMove.guestId ? { ...guest, tableId: pendingMove.tableId } : guest))
      : guests;
  const waiting = unseated(live);

  async function place(guestId: string, tableId: string) {
    const guest = live.find((item) => item.id === guestId);
    if (!guest || (guest.tableId ?? "") === tableId) return;
    const table = tables.find((item) => item.id === tableId);
    if (table && !canPlaceGuest({ seated: seatedAt(live, table.id).length, capacity: table.capacity, alreadyThere: false })) {
      setProblem(`La table ${table.name} est pleine.`);
      return;
    }
    setProblem("");
    setPendingMove({ stamp, guestId, tableId: tableId || null });
    const data = new FormData();
    data.set("wedding_id", weddingId);
    data.set("guest_id", guestId);
    data.set("table_id", tableId);
    const result = await assignSeat(data);
    if (result.error) {
      setPendingMove(null);
      setProblem(result.error);
      return;
    }
    router.refresh();
  }

  function dropAt(x: number, y: number): string | null {
    for (const node of document.elementsFromPoint(x, y)) {
      if (!(node instanceof Element) || node.closest("[data-ghost]")) continue;
      const zone = node.closest("[data-drop]");
      if (zone) return zone.getAttribute("data-drop") ?? "";
    }
    return null;
  }

  function startDrag(event: PointerEvent<HTMLButtonElement>, guestId: string) {
    if (!editable || event.button !== 0) return;
    event.preventDefault();
    dragId.current = guestId;
    event.currentTarget.setPointerCapture(event.pointerId);
    setDrag({ guestId, x: event.clientX, y: event.clientY, over: dropAt(event.clientX, event.clientY) });
  }

  function moveDrag(event: PointerEvent<HTMLButtonElement>) {
    const guestId = dragId.current;
    if (!guestId) return;
    setDrag({ guestId, x: event.clientX, y: event.clientY, over: dropAt(event.clientX, event.clientY) });
  }

  function endDrag(event: PointerEvent<HTMLButtonElement>) {
    const guestId = dragId.current;
    if (!guestId) return;
    const over = dropAt(event.clientX, event.clientY);
    dragId.current = null;
    setDrag(null);
    if (over !== null) void place(guestId, over);
  }

  const dragging = live.find((guest) => guest.id === drag?.guestId);

  return (
    <div className="grid min-w-0 max-w-full gap-4">
      {problem ? <Alert>{problem}</Alert> : null}
      <div className="grid min-w-0 gap-3 md:grid-cols-2">
        {tables.map((table) => {
          const seated = seatedAt(live, table.id);
          const full = tableIsFull(seated.length, table.capacity);
          const hot = drag?.over === table.id;
          return (
            <section
              key={table.id}
              data-drop={table.id}
              className={`min-w-0 rounded-3xl border bg-paper p-4 ${full ? "border-danger" : hot ? "border-ink" : "border-line"}`}
            >
              <div className="flex min-w-0 items-start gap-3">
                <ShapeMark shape={table.shape} />
                <div className="min-w-0 flex-1">
                  <h2 className="break-words text-lg font-semibold tracking-tight">{table.name}</h2>
                  <p className="text-sm text-muted">
                    {shapeLabel(table.shape)} ·{" "}
                    <span className="tabular-nums">
                      {seated.length}/{table.capacity}
                    </span>
                    <span className="sr-only"> places occupées</span>
                  </p>
                </div>
              </div>
              {full ? (
                <p role="alert" className="mt-2 text-sm text-danger">
                  Table pleine
                </p>
              ) : null}
              <ul className="mt-3 grid gap-2">
                {seated.map((guest) => (
                  <GuestRow
                    key={guest.id}
                    guest={guest}
                    tables={tables}
                    counts={countMap(live, tables)}
                    editable={editable}
                    showDiets={showDiets}
                    onPlace={place}
                    onDragStart={startDrag}
                    onDragMove={moveDrag}
                    onDragEnd={endDrag}
                  />
                ))}
                {seated.length === 0 ? <li className="text-sm text-muted">Aucun invité.</li> : null}
              </ul>
              {editable && shapesReady ? (
                <form action={updateTable} className="mt-4 grid min-w-0 gap-3 border-t border-line pt-3">
                  <input type="hidden" name="wedding_id" value={weddingId} />
                  <input type="hidden" name="id" value={table.id} />
                  <Field label={`Nom de ${table.name}`}>
                    <TextInput name="name" defaultValue={table.name} required maxLength={40} />
                  </Field>
                  <div className="grid min-w-0 gap-3 sm:grid-cols-2">
                    <Field label="Forme">
                      <SelectInput name="shape" defaultValue={table.shape}>
                        <option value="round">Ronde</option>
                        <option value="rect">Rectangulaire</option>
                      </SelectInput>
                    </Field>
                    <Field label="Places">
                      <TextInput name="capacity" type="number" min={1} max={30} defaultValue={table.capacity} required />
                    </Field>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button type="submit" variant="secondary">
                      Enregistrer
                    </Button>
                  </div>
                </form>
              ) : null}
              {editable ? (
                <form action={removeTable} className="mt-2">
                  <input type="hidden" name="wedding_id" value={weddingId} />
                  <input type="hidden" name="id" value={table.id} />
                  <button type="submit" className="min-h-11 text-sm text-muted underline">
                    Supprimer la table
                  </button>
                </form>
              ) : null}
            </section>
          );
        })}
      </div>
      <section data-drop="" className={`min-w-0 rounded-3xl border bg-paper p-4 ${drag?.over === "" ? "border-ink" : "border-line"}`}>
        <h2 className="text-lg font-semibold tracking-tight">Invités non placés</h2>
        <p className="mt-1 text-sm text-muted">
          {waiting.length} en attente. Glissez un nom, ou choisissez la table au clavier.
        </p>
        {waiting.length === 0 ? <p className="mt-3 text-sm text-muted">Tout le monde a une table.</p> : null}
        <ul className="mt-3 grid gap-2">
          {waiting.map((guest) => (
            <GuestRow
              key={guest.id}
              guest={guest}
              tables={tables}
              counts={countMap(live, tables)}
              editable={editable}
              showDiets={showDiets}
              onPlace={place}
              onDragStart={startDrag}
              onDragMove={moveDrag}
              onDragEnd={endDrag}
            />
          ))}
        </ul>
      </section>
      <PrintPlan tables={tables} guests={live} showDiets={showDiets} />
      {dragging && drag ? (
        <div
          data-ghost
          className="pointer-events-none fixed z-50 max-w-[12rem] truncate rounded-full border border-line bg-paper px-3 py-2 text-sm shadow-[var(--vow-shadow)]"
          style={{ left: drag.x + 12, top: drag.y + 12 }}
        >
          {dragging.fullName}
        </div>
      ) : null}
    </div>
  );
}

function countMap(guests: SeatGuest[], tables: SeatTable[]) {
  return new Map(tables.map((table) => [table.id, seatedAt(guests, table.id).length]));
}

function GuestRow({
  guest,
  tables,
  counts,
  editable,
  showDiets,
  onPlace,
  onDragStart,
  onDragMove,
  onDragEnd,
}: {
  guest: SeatGuest;
  tables: SeatTable[];
  counts: Map<string, number>;
  editable: boolean;
  showDiets: boolean;
  onPlace: (guestId: string, tableId: string) => void;
  onDragStart: (event: PointerEvent<HTMLButtonElement>, guestId: string) => void;
  onDragMove: (event: PointerEvent<HTMLButtonElement>) => void;
  onDragEnd: (event: PointerEvent<HTMLButtonElement>) => void;
}) {
  const name = (
    <>
      <span className="min-w-0 flex-1 break-words font-medium">{guest.fullName}</span>
      {showDiets ? <DietMarks diet={guest.diet} allergens={guest.allergens} /> : null}
    </>
  );
  return (
    <li className="grid min-w-0 gap-2 rounded-2xl border border-line px-3 py-2 sm:grid-cols-[minmax(0,1fr)_12rem] sm:items-center">
      {editable ? (
        <button
          type="button"
          tabIndex={-1}
          className="flex min-h-11 min-w-0 cursor-grab touch-none items-center gap-2 text-left text-sm"
          aria-label={`Déplacer ${guest.fullName}`}
          onPointerDown={(event) => onDragStart(event, guest.id)}
          onPointerMove={onDragMove}
          onPointerUp={onDragEnd}
          onPointerCancel={onDragEnd}
        >
          {name}
        </button>
      ) : (
        <div className="flex min-h-11 min-w-0 items-center gap-2 text-sm">{name}</div>
      )}
      {editable ? (
        <label className="grid min-w-0 gap-1 text-xs text-muted">
          Placer à…
          <select
            aria-label={`Placer ${guest.fullName} à`}
            className={fieldClass}
            value={guest.tableId ?? ""}
            onChange={(event) => onPlace(guest.id, event.target.value)}
          >
            <option value="">Non placé</option>
            {tables.map((table) => {
              const full = tableIsFull(counts.get(table.id) ?? 0, table.capacity);
              const here = guest.tableId === table.id;
              return (
                <option key={table.id} value={table.id} disabled={full && !here}>
                  {table.name}
                  {full ? " (pleine)" : ""}
                </option>
              );
            })}
          </select>
        </label>
      ) : null}
    </li>
  );
}

function DietMarks({ diet, allergens }: { diet: Diet | null; allergens: Allergen[] }) {
  const dietName = diet && diet !== "none" ? dietLabel(diet) : "";
  const allergy = allergens.map(allergenLabel).join(", ");
  if (!dietName && !allergy) return null;
  const label = [dietName, allergy].filter(Boolean).join(", ");
  return (
    <span className="inline-flex shrink-0 items-center gap-1 text-muted" title={label} aria-label={label}>
      {dietName ? <ForkIcon /> : null}
      {allergy ? <SparkIcon /> : null}
    </span>
  );
}

function ShapeMark({ shape }: { shape: TableShape }) {
  return (
    <span
      aria-hidden
      className={`mt-1 h-8 w-8 shrink-0 border border-ink ${shape === "round" ? "rounded-full" : "rounded-md"}`}
    />
  );
}

function ForkIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      <path d="M6 2v4a2 2 0 0 1-2 2H3M5 2v12M9 2c0 2.5 1.5 4 1.5 4S12 4.5 12 2M10.5 6v8" />
    </svg>
  );
}

function SparkIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      <path d="M8 1.5 9.2 6.2 14 8 9.2 9.8 8 14.5 6.8 9.8 2 8l4.8-1.8L8 1.5Z" />
    </svg>
  );
}

function PrintPlan({ tables, guests, showDiets }: { tables: SeatTable[]; guests: SeatGuest[]; showDiets: boolean }) {
  return (
    <div className="seating-print hidden print:block">
      <section className="seating-page">
        <h1 className="font-serif text-4xl">Plan de table</h1>
        <p className="mt-2 text-sm">Vue d&apos;ensemble</p>
        <ul className="mt-6 grid gap-4">
          {tables.map((table) => (
            <li key={table.id}>
              <p className="font-medium">
                {table.name} · {shapeLabel(table.shape)} · {seatedAt(guests, table.id).length}/{table.capacity}
              </p>
              <p className="text-sm">{seatedAt(guests, table.id).map((guest) => guest.fullName).join(", ") || "Aucun invité"}</p>
            </li>
          ))}
        </ul>
      </section>
      {tables.map((table) => {
        const seated = seatedAt(guests, table.id);
        return (
          <section key={table.id} className="seating-page">
            <h1 className="font-serif text-4xl">{table.name}</h1>
            <p className="mt-2 text-sm">
              {shapeLabel(table.shape)} · {seated.length}/{table.capacity}
              {tableIsFull(seated.length, table.capacity) ? " · Table pleine" : ""}
            </p>
            <ul className="mt-6 grid gap-2">
              {seated.map((guest) => (
                <li key={guest.id} className="text-base">
                  {guest.fullName}
                  {showDiets && guest.diet && guest.diet !== "none" ? ` · ${dietLabel(guest.diet)}` : ""}
                  {showDiets && guest.allergens.length > 0 ? ` · ${guest.allergens.map(allergenLabel).join(", ")}` : ""}
                </li>
              ))}
              {seated.length === 0 ? <li>Aucun invité.</li> : null}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
