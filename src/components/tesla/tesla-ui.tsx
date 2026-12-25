import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";

export function TeslaTabs({
  tabs,
  active,
}: {
  tabs: Array<{ id: string; label: string; href: string }>;
  active: string;
}) {
  return (
    <div className="border-b border-line">
      <div className="flex">
        {tabs.map((tab) => {
          const on = tab.id === active;
          return (
            <Link
              key={tab.id}
              href={tab.href}
              className={`relative flex-1 px-2 py-3 text-center text-[15px] font-medium tracking-[-0.01em] ${on ? "text-ink" : "text-muted"}`}
            >
              {tab.label}
              {on ? <span className="absolute inset-x-4 bottom-0 h-0.5 bg-ink" /> : null}
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export function TeslaRow({
  href,
  icon,
  title,
  detail,
  trailing,
}: {
  href?: string;
  icon?: ReactNode;
  title: string;
  detail?: string;
  trailing?: ReactNode;
}) {
  const body = (
    <>
      {icon ? <span className="text-muted">{icon}</span> : null}
      <span className="min-w-0 flex-1">
        <span className="block text-[17px] font-medium leading-5 tracking-[-0.01em] text-ink">{title}</span>
        {detail ? <span className="mt-1 block text-[13px] font-normal text-muted">{detail}</span> : null}
      </span>
      {trailing ?? (href ? <ChevronRight className="h-5 w-5 shrink-0 text-muted" strokeWidth={1.6} aria-hidden /> : null)}
    </>
  );
  const className = "flex min-h-[4.25rem] items-center gap-4 border-b border-line px-1 py-3";
  if (href) {
    return (
      <Link href={href} className={className}>
        {body}
      </Link>
    );
  }
  return <div className={className}>{body}</div>;
}

export function TeslaEmpty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-16 text-center">
      <span className="mb-4 text-muted" aria-hidden>
        <svg viewBox="0 0 24 24" className="h-12 w-12" fill="none" stroke="currentColor" strokeWidth="1.4">
          <rect x="4" y="6" width="16" height="13" rx="2" />
          <path d="m8 14 2.2-2.2a1 1 0 0 1 1.4 0L16 16" />
          <circle cx="9" cy="10" r="1" />
        </svg>
      </span>
      <p className="text-[17px] font-medium tracking-[-0.01em] text-ink">{title}</p>
      {children ? <div className="mt-2 max-w-sm text-[13px] leading-5 text-muted">{children}</div> : null}
    </div>
  );
}

export function TeslaProgress({ label, detail, value }: { label: string; detail?: string; value: number }) {
  const width = Math.max(0, Math.min(100, value));
  return (
    <div className="rounded-2xl bg-paper px-4 py-4">
      <p className="text-[15px] font-medium text-ink">{label}</p>
      {detail ? <p className="mt-1 text-[13px] text-muted">{detail}</p> : null}
      <div className="mt-4 h-1 overflow-hidden rounded-full bg-line">
        <div className="h-full rounded-full bg-[#3DDC84]" style={{ width: `${width}%` }} />
      </div>
    </div>
  );
}

export function TeslaSegmented({
  options,
  value,
}: {
  options: Array<{ id: string; label: string; href: string }>;
  value: string;
}) {
  return (
    <div className="grid grid-cols-3 gap-1 rounded-xl bg-paper p-1">
      {options.map((option) => (
        <Link
          key={option.id}
          href={option.href}
          className={`rounded-lg px-2 py-2 text-center text-[13px] font-medium ${option.id === value ? "bg-ink text-ivory" : "text-muted"}`}
        >
          {option.label}
        </Link>
      ))}
    </div>
  );
}
