import { RinglinkWordmark } from "@/components/brand/ringlink-wordmark";
import { cn } from "@/lib/cn";

export function Logo({ className }: { variant?: "ink" | "white"; className?: string }) {
  return <RinglinkWordmark className={className} />;
}

export function LogoMark({ className }: { variant?: "ink" | "white"; className?: string }) {
  return (
    <span className={cn("inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#1c140f] text-[0.55rem] tracking-[0.18em] text-[#f4efe8]", className)} aria-label="RINGLINK">
      RL
    </span>
  );
}
