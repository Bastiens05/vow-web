import Link from "next/link";
import { CONTACT_EMAIL, CONTACT_MAILTO } from "@/lib/contact";

const links = [
  { href: "/tarifs", label: "Tarifs" },
  { href: "/cgu", label: "CGU" },
  { href: "/confidentialite", label: "Confidentialité" },
  { href: "/mentions-legales", label: "Mentions légales" },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-ivory">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-8 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
        <p>© 2026 Ringlink · <a className="underline-offset-4 hover:text-ink hover:underline" href={CONTACT_MAILTO}>{CONTACT_EMAIL}</a></p>
        <nav aria-label="Informations légales" className="flex flex-wrap items-center gap-x-2 gap-y-2">
          {links.map((link, index) => (
            <span key={link.href} className="inline-flex items-center gap-2">
              {index > 0 ? <span aria-hidden="true">·</span> : null}
              <Link href={link.href} className="underline-offset-4 hover:text-ink hover:underline">
                {link.label}
              </Link>
            </span>
          ))}
        </nav>
      </div>
    </footer>
  );
}
