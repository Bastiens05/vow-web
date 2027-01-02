import type { ReactNode } from "react";
import Link from "next/link";
import { RinglinkWordmark } from "@/components/brand/ringlink-wordmark";
import { CONTACT_EMAIL, CONTACT_MAILTO } from "@/lib/contact";

export function LegalScreen({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="rl-login rl-legal">
      <article className="rl-login-card rl-legal-card">
        <Link href="/" aria-label="RINGLINK">
          <RinglinkWordmark className="rl-login-logo" />
        </Link>
        <h1>{title}</h1>
        <div className="rl-legal-copy">{children}</div>
        <p className="rl-legal-help">
          Contact : <a href={CONTACT_MAILTO}>{CONTACT_EMAIL}</a>
        </p>
        <p className="rl-login-legal">
          <Link href="/connexion">Retour</Link>
          {" · "}
          <Link href="/cgu">CGU</Link>
          {" · "}
          <Link href="/cgv">CGV</Link>
          {" · "}
          <Link href="/confidentialite">Confidentialité</Link>
          {" · "}
          <Link href="/sous-traitance">Sous-traitance</Link>
          {" · "}
          <Link href="/charte-testeurs">Charte testeurs</Link>
          {" · "}
          <Link href="/mentions-legales">Mentions légales</Link>
          {" · "}
          <Link href="/contact">Contact</Link>
        </p>
      </article>
    </div>
  );
}
