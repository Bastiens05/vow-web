"use client";

import { useRef, useState, type ReactNode } from "react";
import { SWIPE_ACTION_PX, swipeDecision, swipeRestOffset } from "@/lib/domain/swipe";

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
  const shell = useRef<HTMLDivElement>(null);
  const start = useRef<{ x: number; y: number; origin: number } | null>(null);
  const offsetRef = useRef(0);
  const timer = useRef<number | null>(null);
  const [offset, setOffset] = useState(0);
  const [menu, setMenu] = useState(false);

  function clearTimer() {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = null;
  }

  function moveTo(next: number) {
    offsetRef.current = next;
    setOffset(next);
  }

  function act(kind: "paid" | "delete") {
    setMenu(false);
    moveTo(0);
    if (kind === "paid") onPaid?.();
    else onDelete();
  }

  function release(commit: boolean) {
    clearTimer();
    start.current = null;
    const width = shell.current?.clientWidth ?? 0;
    const decision = swipeDecision(offsetRef.current, width, Boolean(onPaid));
    if (!commit && (decision === "commit-end" || decision === "commit-start")) {
      moveTo(decision === "commit-end" ? -SWIPE_ACTION_PX : SWIPE_ACTION_PX);
      return;
    }
    if (decision === "commit-end") {
      act("delete");
      return;
    }
    if (decision === "commit-start") {
      act("paid");
      return;
    }
    const rest = swipeRestOffset(decision);
    moveTo(rest ?? 0);
  }

  return (
    <div ref={shell} className="relative overflow-hidden rounded-2xl">
      {onPaid ? (
        <button
          type="button"
          className="absolute inset-y-0 left-0 z-0 flex w-28 items-center bg-[#1f7a4d] pl-4 text-sm font-medium text-ivory"
          tabIndex={offset >= SWIPE_ACTION_PX ? 0 : -1}
          onClick={() => act("paid")}
        >
          {paid ? "À payer" : "Payé"}
        </button>
      ) : null}
      <button
        type="button"
        className="absolute inset-y-0 right-0 z-0 flex w-28 items-center justify-end bg-[#9f3a32] pr-4 text-sm font-medium text-ivory"
        tabIndex={offset <= -SWIPE_ACTION_PX ? 0 : -1}
        onClick={() => act("delete")}
      >
        Supprimer
      </button>
      <div
        className="relative z-10 bg-paper touch-pan-y"
        style={{ transform: `translateX(${offset}px)` }}
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          try {
            event.currentTarget.setPointerCapture(event.pointerId);
          } catch {
            /* the pointer can already be gone */
          }
          start.current = { x: event.clientX, y: event.clientY, origin: offsetRef.current };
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
            moveTo(0);
            if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
            return;
          }
          if (Math.abs(dx) > 8) clearTimer();
          const width = shell.current?.clientWidth ?? 0;
          const limit = width > 0 ? width : SWIPE_ACTION_PX;
          const next = Math.max(-limit, Math.min(onPaid ? limit : 0, start.current.origin + dx));
          moveTo(next);
        }}
        onPointerUp={() => release(true)}
        onPointerCancel={() => release(false)}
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
