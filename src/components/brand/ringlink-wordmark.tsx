import { cn } from "@/lib/cn";

export function RinglinkWordmark({ className }: { className?: string }) {
  return (
    <span className={cn("rl-wordmark", className)} aria-label="RINGLINK">
      RINGLINK
    </span>
  );
}
