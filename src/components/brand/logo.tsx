import { cn } from "@/lib/cn";

/**
 * Logo texte provisoire. Tout le mot RINGLINK et les deux alliances vivent ici :
 * remplacer ce fichier par le logo définitif.
 * Monochrome : les traits suivent currentColor.
 */
export function Logo({ variant = "ink", className }: { variant?: "ink" | "white"; className?: string }) {
  return (
    <span
      role="img"
      aria-label="Ringlink"
      className={cn(
        "inline-flex max-w-full items-center whitespace-nowrap text-[12.5px] font-light leading-none tracking-[0.42em] text-current",
        variant === "white" && "drop-shadow-[0_1px_2px_rgba(18,17,16,0.55)]",
        className,
      )}
      style={{ fontFamily: "var(--font-inter), ui-sans-serif, system-ui, sans-serif", fontWeight: 300 }}
    >
      <span aria-hidden="true">RING</span>
      <RingsMark className="-ml-[0.18em] mr-[0.32em] h-[1.28em] w-[1.9em] shrink-0" />
      <span aria-hidden="true" className="-mr-[0.42em]">
        LINK
      </span>
    </span>
  );
}

/** Deux alliances fines entrelacées. La couleur suit le texte, sans second trait bleu. */
export function RingsMark({ className }: { className?: string }) {
  return (
    <svg viewBox="5 2 26 17.5" className={className} aria-hidden="true" fill="none">
      <g stroke="currentColor" strokeWidth="1.15">
        <circle cx="22.8" cy="11" r="7.15" />
        <circle cx="13.2" cy="11" r="7.15" />
        <path d="M15.92 9.05A7.15 7.15 0 0 1 21.54 3.96" />
      </g>
    </svg>
  );
}
