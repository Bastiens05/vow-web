"use client";

import Link from "next/link";
import { useActionState, useState, type ReactNode } from "react";
import { RinglinkWordmark } from "@/components/brand/ringlink-wordmark";
import { signIn, type ActionState } from "@/server/actions/auth";

export function LoginScreen({
  nextPath,
  initialEmail = "",
  notice,
}: {
  nextPath: string;
  initialEmail?: string;
  notice?: ReactNode;
}) {
  const [shown, setShown] = useState(false);
  const [state, action, pending] = useActionState(signIn, {} as ActionState);
  const signupHref = `/inscription?next=${encodeURIComponent(nextPath || "/espace")}`;

  return (
    <div className="rl-login">
      <div className="rl-login-card">
        <RinglinkWordmark className="rl-login-logo" />
        <h1>Bon retour</h1>
        <p className="rl-login-intro">Votre e-mail et le mot de passe choisi à l&apos;inscription.</p>
        {notice ? <div className="rl-login-notice">{notice}</div> : null}
        <form action={action} className="rl-login-form">
          <input type="hidden" name="next" value={nextPath || "/espace"} />
          <label className="sr-only" htmlFor="login-email">
            E-mail
          </label>
          <input
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="E-mail"
            defaultValue={initialEmail}
          />
          <div className="rl-login-password">
            <label className="sr-only" htmlFor="login-password">
              Mot de passe
            </label>
            <input
              id="login-password"
              name="password"
              type={shown ? "text" : "password"}
              autoComplete="current-password"
              required
              minLength={8}
              placeholder="Mot de passe"
            />
            <button type="button" className="rl-login-toggle" onClick={() => setShown((value) => !value)} aria-pressed={shown}>
              {shown ? "Masquer" : "Afficher"}
            </button>
          </div>
          {state.error ? (
            <p className="rl-login-error" role="alert">
              {state.error}
            </p>
          ) : null}
          <button type="submit" className="rl-bubble rl-login-submit" disabled={pending}>
            {pending ? "Connexion…" : "Se connecter →"}
          </button>
        </form>
        <p className="rl-login-forgot">
          <Link href="/mot-de-passe-oublie">Mot de passe oublié ?</Link>
        </p>
        <p className="rl-login-signup">
          Pas encore de compte ? <Link href={signupHref}>Créer un compte</Link>
        </p>
        <p className="rl-login-legal">
          <Link href="/cgu">CGU</Link>
          {" · "}
          <Link href="/confidentialite">Confidentialité</Link>
          {" · "}
          <Link href="/mentions-legales">Mentions légales</Link>
        </p>
      </div>
    </div>
  );
}
