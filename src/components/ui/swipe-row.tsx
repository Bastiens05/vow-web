"use client";

import { useRef, useState, type ReactNode } from "react";

export function SwipeRow({
  label,
  paid = false,
  onPaid,
  onDelete,
  children,
}: {
  label: string;
  paid?: boolean;
  onPaid?: () => void;
  onDelete: () => void;
  children: ReactNode;
}) {
  const start = useRef<{ x: number; y: number } | null>(null);
  const timer = useRef<number | null>(null);
  const [offset, setOffset] = useState(0);
  const [menu, setMenu] = useState(false);

  function clearTimer() {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = null;
  }

  function act(kind: "paid" | "delete") {
    setMenu(false);
    setOffset(0);
    if (kind === "paid") onPaid?.();
    else onDelete();
  }

  return (
    <div className="relative overflow-hidden rounded-2xl">
      {onPaid ? <div className="absolute inset-y-0 left-0 flex w-28 items-center bg-[#1f7a4d] pl-4 text-sm font-medium text-ivory">Payé</div> : null}
      <div className="absolute inset-y-0 right-0 flex w-28 items-center justify-end bg-[#9f3a32] pr-4 text-sm font-medium text-ivory">Supprimer</div>
      <div
        className="relative bg-paper touch-pan-y"
        style={{ transform: `translateX(${offset}px)` }}
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          try {
            event.currentTarget.setPointerCapture(event.pointerId);
          } catch {
            /* the pointer can already be gone */
          }
          start.current = { x: event.clientX, y: event.clientY };
          clearTimer();
          timer.current = window.setTimeout(() => {
            start.current = null;
            setMenu(true);
          }, 450);
        }}
        onPointerMove={(event) => {
          if (!start.current) return;
          const dx = event.clientX - start.current.x;
          const dy = event.clientY - start.current.y;
          if (Math.abs(dy) > 28 && Math.abs(dy) > Math.abs(dx)) {
            start.current = null;
            clearTimer();
            setOffset(0);
            if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
            return;
          }
          if (Math.abs(dx) > 8) clearTimer();
          setOffset(Math.max(-112, Math.min(112, dx)));
        }}
        onPointerUp={() => {
          clearTimer();
          start.current = null;
          if (onPaid && offset > 72) act("paid");
          else if (offset < -72) act("delete");
          else setOffset(0);
        }}
        onPointerCancel={() => {
          clearTimer();
          start.current = null;
          setOffset(0);
        }}
        onContextMenu={(event) => {
          event.preventDefault();
          setMenu(true);
        }}
      >
        <div className="flex min-h-14 items-center gap-3 px-3 py-2">
          <div className="min-w-0 flex-1">{children}</div>
          <button
            type="button"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-lg text-ink"
            aria-haspopup="menu"
            aria-expanded={menu}
            aria-label={`Actions pour ${label}`}
            onClick={() => setMenu((open) => !open)}
          >
            ···
          </button>
        </div>
        {menu ? (
          <div role="menu" className="grid gap-1 border-t border-line px-2 py-2">
            {onPaid ? (
              <button type="button" role="menuitem" className="min-h-11 rounded-xl px-3 text-left text-sm" onClick={() => act("paid")}>
                {paid ? "Marquer à payer" : "Payé"}
              </button>
            ) : null}
            <button type="button" role="menuitem" className="min-h-11 rounded-xl px-3 text-left text-sm text-[#9f3a32]" onClick={() => act("delete")}>
              Supprimer
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
