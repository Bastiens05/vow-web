export const ringMotion = {
  progress: 0,
  px: 0,
  py: 0,
  dragYaw: 0,
  velocity: 0,
  dragging: false,
  onScroll: null as null | (() => void),
};

let stageAway = false;

function paintStage() {
  const stage = document.querySelector(".ringlink-stage");
  if (!(stage instanceof HTMLElement)) return;
  const away = ringMotion.progress > 0.08;
  if (away === stageAway) return;
  stageAway = away;
  stage.classList.toggle("is-away", away);
}

const DRAG_SLOP = 10;

export function attachRinglinkMotion(scroller: HTMLElement) {
  const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let active: { id: number; x: number; y: number; lastX: number; lastT: number; drag: boolean } | null = null;

  const onScroll = () => {
    const max = scroller.scrollHeight - scroller.clientHeight;
    ringMotion.progress = max > 0 ? scroller.scrollTop / max : 0;
    paintStage();
    if (reduced()) ringMotion.onScroll?.();
  };

  const onDown = (event: PointerEvent) => {
    if (reduced()) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    active = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      lastX: event.clientX,
      lastT: performance.now(),
      drag: false,
    };
  };

  const onMove = (event: PointerEvent) => {
    if (reduced()) return;
    if (!active || event.pointerId !== active.id) {
      if (event.pointerType === "mouse" && !ringMotion.dragging) {
        ringMotion.px = (event.clientX / window.innerWidth) * 2 - 1;
        ringMotion.py = (event.clientY / window.innerHeight) * 2 - 1;
      }
      return;
    }
    const dx = event.clientX - active.x;
    const dy = event.clientY - active.y;
    if (!active.drag) {
      if (Math.hypot(dx, dy) < DRAG_SLOP) return;
      if (Math.abs(dy) > Math.abs(dx)) {
        active = null;
        return;
      }
      active.drag = true;
      ringMotion.dragging = true;
      ringMotion.velocity = 0;
    }
    const now = performance.now();
    const step = event.clientX - active.lastX;
    const dt = Math.max(16, now - active.lastT) / 1000;
    const gain = event.pointerType === "mouse" ? 0.007 : 0.011;
    ringMotion.dragYaw += step * gain;
    ringMotion.velocity = (step * gain) / dt;
    active.lastX = event.clientX;
    active.lastT = now;
    if (event.cancelable) event.preventDefault();
  };

  const onUp = (event: PointerEvent) => {
    if (!active || event.pointerId !== active.id) return;
    ringMotion.dragging = false;
    active = null;
  };

  scroller.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("pointerdown", onDown);
  window.addEventListener("pointermove", onMove, { passive: false });
  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onUp);
  onScroll();

  return () => {
    scroller.removeEventListener("scroll", onScroll);
    window.removeEventListener("pointerdown", onDown);
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    window.removeEventListener("pointercancel", onUp);
    ringMotion.progress = 0;
    ringMotion.px = 0;
    ringMotion.py = 0;
    ringMotion.dragYaw = 0;
    ringMotion.velocity = 0;
    ringMotion.dragging = false;
    ringMotion.onScroll = null;
  };
}
