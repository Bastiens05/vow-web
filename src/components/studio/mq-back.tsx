import Link from "next/link";

export function MqBack({ href, label }: { href: string; label: string }) {
  return (
    <Link className="back" href={href}>
      <span className="circle">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M19 12H5M12 19l-7-7 7-7" />
        </svg>
      </span>
      <span>{label}</span>
    </Link>
  );
}
