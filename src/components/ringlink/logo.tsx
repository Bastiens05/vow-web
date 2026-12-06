/**
 * Provisional Ringlink mark. Swap this component when the final logo arrives.
 * The two strokes cross over and under: platinum in front at the top,
 * champagne gold in front at the bottom.
 */

type Point = { x: number; y: number };

const LEFT: Point = { x: 32, y: 40 };
const RIGHT: Point = { x: 54, y: 40 };
const RADIUS = 16;

function crossingAngle(from: Point, to: Point, radius: number, upper: boolean): number {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const distance = Math.hypot(dx, dy);
  const along = distance / 2;
  const rise = Math.sqrt(Math.max(0, radius * radius - along * along));
  const ux = dx / distance;
  const uy = dy / distance;
  const sign = upper ? -1 : 1;
  const x = from.x + ux * along + sign * -uy * rise;
  const y = from.y + uy * along + sign * ux * rise;
  return Math.atan2(y - from.y, x - from.x);
}

function arc(center: Point, radius: number, start: number, end: number): string {
  const x0 = center.x + radius * Math.cos(start);
  const y0 = center.y + radius * Math.sin(start);
  const x1 = center.x + radius * Math.cos(end);
  const y1 = center.y + radius * Math.sin(end);
  const delta = end - start;
  const large = Math.abs(delta) > Math.PI ? 1 : 0;
  const sweep = delta > 0 ? 1 : 0;
  return `M ${x0.toFixed(2)} ${y0.toFixed(2)} A ${radius} ${radius} 0 ${large} ${sweep} ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}

export function InterlacedRings({ className, cutout = "#F4F5F7" }: { className?: string; cutout?: string }) {
  const top = crossingAngle(LEFT, RIGHT, RADIUS, true);
  const overpass = arc(LEFT, RADIUS, top - 0.42, top + 0.42);
  return (
    <svg className={className} viewBox="14 22 58 36" fill="none" aria-hidden="true">
      <circle cx={LEFT.x} cy={LEFT.y} r={RADIUS} stroke="#121417" strokeWidth="1.35" />
      <circle cx={RIGHT.x} cy={RIGHT.y} r={RADIUS} stroke="#1F4E79" strokeWidth="1.35" />
      <path d={overpass} stroke={cutout} strokeWidth="3.2" strokeLinecap="round" />
      <path d={overpass} stroke="#121417" strokeWidth="1.35" strokeLinecap="round" />
    </svg>
  );
}

export function RinglinkLogo({ className }: { className?: string }) {
  return (
    <span className={className ? `ringlink-wordmark ${className}` : "ringlink-wordmark"}>
      <span className="ringlink-word">Ring</span>
      <InterlacedRings className="ringlink-wordmark-mark" />
      <span className="ringlink-word">Link</span>
    </span>
  );
}
