import Link from "next/link";

export function MkBack({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className="mk-back">
      <span className="round" aria-hidden>
        ←
      </span>
      <span>{label}</span>
    </Link>
  );
}

export function MkLegal({ children }: { children: React.ReactNode }) {
  return <footer className="mk-legal">{children}</footer>;
}
