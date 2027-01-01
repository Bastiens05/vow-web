"use client";

import { SUPPORT_EMAIL, SUPPORT_MAILTO } from "@/lib/contact";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="rl-login rl-legal">
      <article className="rl-login-card rl-legal-card">
        <h1>Une erreur est survenue</h1>
        <div className="rl-legal-copy">
          <p>
            Réessayez. Si cela continue, écrivez à <a href={SUPPORT_MAILTO}>{SUPPORT_EMAIL}</a>.
          </p>
        </div>
        <button type="button" className="rl-bubble rl-login-submit" onClick={() => reset()}>
          Réessayer
        </button>
      </article>
    </div>
  );
}
