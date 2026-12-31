import Link from "next/link";
import { RinglinkWordmark } from "@/components/brand/ringlink-wordmark";

export default function NotFound() {
  return (
    <div className="rl-login rl-legal">
      <article className="rl-login-card rl-legal-card">
        <Link href="/" aria-label="RINGLINK">
          <RinglinkWordmark className="rl-login-logo" />
        </Link>
        <h1>Page introuvable</h1>
        <div className="rl-legal-copy">
          <p>Ce lien ne correspond à aucune page, ou vous n&apos;y avez pas accès.</p>
        </div>
        <Link href="/" className="rl-bubble rl-login-submit">
          Retour à l&apos;accueil
        </Link>
      </article>
    </div>
  );
}
