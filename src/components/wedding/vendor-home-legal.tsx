import Link from "next/link";
import { CookieManageButton } from "@/components/consent/cookie-consent";

export function VendorHomeLegal() {
  return (
    <nav className="mqv-legal" aria-label="Mentions légales">
      <Link href="/cgv">CGV</Link>
      <Link href="/mentions-legales">Mentions légales</Link>
      <Link href="/confidentialite">Confidentialité</Link>
      <CookieManageButton />
    </nav>
  );
}
