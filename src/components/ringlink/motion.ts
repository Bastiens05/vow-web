export const ringMotion = {
  progress: 0,
  px: 0,
  py: 0,
};

export function attachRinglinkMotion(scroller: HTMLElement) {
  const onScroll = () => {
    const max = scroller.scrollHeight - scroller.clientHeight;
    ringMotion.progress = max > 0 ? scroller.scrollTop / max : 0;
  };
  const onPointer = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    ringMotion.px = (event.clientX / window.innerWidth) * 2 - 1;
    ringMotion.py = (event.clientY / window.innerHeight) * 2 - 1;
  };
  const onOrientation = (event: DeviceOrientationEvent) => {
    if (event.gamma == null) return;
    ringMotion.px = Math.max(-1, Math.min(1, event.gamma / 28));
    ringMotion.py = Math.max(-1, Math.min(1, ((event.beta ?? 40) - 40) / 28));
  };
  scroller.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("pointermove", onPointer, { passive: true });
  window.addEventListener("deviceorientation", onOrientation);
  onScroll();
  return () => {
    scroller.removeEventListener("scroll", onScroll);
    window.removeEventListener("pointermove", onPointer);
    window.removeEventListener("deviceorientation", onOrientation);
    ringMotion.progress = 0;
    ringMotion.px = 0;
    ringMotion.py = 0;
  };
}
