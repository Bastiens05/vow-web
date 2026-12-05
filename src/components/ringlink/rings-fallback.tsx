import { InterlacedRings } from "./logo";

export function RingsFallback({ hidden = false }: { hidden?: boolean }) {
  return (
    <div className={hidden ? "ringlink-fallback is-hidden" : "ringlink-fallback"}>
      <InterlacedRings className="ringlink-fallback-mark" />
    </div>
  );
}
