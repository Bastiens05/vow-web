import Link from "next/link";
import type { BriefLine } from "@/lib/domain/morning-brief";

export function MorningBrief({ lines, compact = false }: { lines: BriefLine[]; compact?: boolean }) {
  return (
    <section className={compact ? "brief compact" : "brief"} aria-label="Le point du matin">
      <h2>Le point du matin</h2>
      {lines.length === 0 ? <p>Rien à signaler ce matin.</p> : null}
      <ul>
        {lines.map((line) => (
          <li key={line.id}>
            <Link href={line.href}>{line.text}</Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
