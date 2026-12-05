"use client";

import Link from "next/link";
import { useLinkStatus } from "next/link";
import { useRef } from "react";
import { cn } from "@/lib/cn";
import { LineIcon, type IconName } from "@/components/ui/line-icon";

export type { IconName };

export function NavLink({
  href,
  label,
  icon,
  active,
  variant,
  unread = false,
  onQuick,
  onActivate,
}: {
  href: string;
  label: string;
  icon: IconName;
  active: boolean;
  variant: "side" | "tab";
  unread?: boolean;
  onQuick?: () => void;
  onActivate?: (event: { preventDefault: () => void }) => void;
}) {
  const timer = useRef<number | null>(null);
  const held = useRef(false);
  function clearHold() {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = null;
  }
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      onPointerDown={() => {
        if (!onQuick) return;
        held.current = false;
        clearHold();
        timer.current = window.setTimeout(() => {
          held.current = true;
          onQuick();
        }, 450);
      }}
      onPointerUp={clearHold}
      onPointerCancel={clearHold}
      onContextMenu={(event) => {
        if (!onQuick) return;
        event.preventDefault();
        onQuick();
      }}
      onClick={(event) => {
        if (held.current) {
          event.preventDefault();
          held.current = false;
          return;
        }
        onActivate?.(event);
      }}
      onKeyDown={(event) => {
        if (onQuick && event.key === "Enter" && event.shiftKey) {
          event.preventDefault();
          onQuick();
        }
      }}
      className={cn(
        variant === "side" && "flex min-h-12 items-center gap-3 rounded-full px-3 text-base transition",
        variant === "side" && (active ? "bg-accent-soft font-medium text-ink" : "text-ink hover:bg-ink/[0.04]"),
        variant === "tab" && "flex min-h-[3.25rem] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl px-1 text-center text-xs font-medium leading-tight",
        variant === "tab" && (active ? "text-ink" : "text-muted"),
      )}
    >
      <NavBody label={label} icon={icon} tab={variant === "tab"} active={active} unread={unread} />
    </Link>
  );
}

function NavBody({ label, icon, tab, active, unread }: { label: string; icon: IconName; tab: boolean; active: boolean; unread: boolean }) {
  const { pending } = useLinkStatus();
  return (
    <span className={cn("inline-flex items-center gap-2", tab && "flex-col gap-1", pending && "opacity-60")}>
      <span className="relative">
        <LineIcon name={icon} className="h-5 w-5" />
        {unread ? <span className="absolute -right-1 -top-0.5 h-2.5 w-2.5 rounded-full bg-accent" aria-label="Non lu" /> : null}
      </span>
      <span className={tab ? "max-w-full truncate text-center text-xs leading-none" : undefined}>{label}</span>
      {tab && active ? <span className="mt-0.5 h-0.5 w-4 rounded-full bg-ink" aria-hidden /> : null}
      {pending ? <span className="sr-only">Chargement</span> : null}
      {active ? <span className="sr-only">Page actuelle</span> : null}
    </span>
  );
}

