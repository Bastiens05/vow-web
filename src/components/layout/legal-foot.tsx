import Link from "next/link";

export function LegalFoot() {
  return (
    <nav className="rl-legal-foot" aria-label="Mentions légales">
      <Link href="/cgu">CGU</Link>
      <Link href="/cgv">CGV</Link>
      <Link href="/confidentialite">Confidentialité</Link>
      <Link href="/mentions-legales">Mentions légales</Link>
      <Link href="/contact">Contact</Link>
    </nav>
  );
}
