"use client";

import Link from "next/link";
import { useActionState } from "react";
import { RinglinkAuthShell } from "@/components/auth/ringlink-auth-shell";
import { requestPasswordReset } from "@/server/actions/auth";

export default function ForgotPasswordPage() {
  const [state, action, pending] = useActionState(requestPasswordReset, {});
  return (
    <RinglinkAuthShell>
      <h1>Mot de passe oublié</h1>
      <p className="rl-login-intro">
        Un e-mail permet de choisir un nouveau mot de passe. C&apos;est aussi le chemin pour un compte créé sans mot de passe.
      </p>
      <form action={action} className="rl-login-form">
        <label className="sr-only" htmlFor="reset-email">
          E-mail
        </label>
        <input id="reset-email" name="email" type="email" autoComplete="email" required placeholder="E-mail" />
        {state.error ? (
          <p className="rl-login-error" role="alert">
            {state.error}
          </p>
        ) : null}
        {state.success ? <p className="rl-login-intro">{state.success}</p> : null}
        <button type="submit" className="rl-bubble rl-login-submit" disabled={pending}>
          {pending ? "Envoi…" : "Recevoir le lien"}
        </button>
      </form>
      <p className="rl-login-forgot">
        <Link href="/connexion">Retour à la connexion</Link>
      </p>
    </RinglinkAuthShell>
  );
}
