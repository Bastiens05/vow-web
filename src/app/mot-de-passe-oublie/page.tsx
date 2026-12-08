"use client";

import Link from "next/link";
import { useActionState, useState, type FormEvent } from "react";
import { AuthDesktopFrame } from "@/components/auth/auth-frame";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, TextInput } from "@/components/ui/field";
import { isValidEmail } from "@/lib/domain/auth-routing";
import { requestPasswordReset } from "@/server/actions/auth";

export default function ForgotPasswordPage() {
  const [state, action, pending] = useActionState(requestPasswordReset, {});
  const [localError, setLocalError] = useState<string | null>(null);
  function validate(event: FormEvent<HTMLFormElement>) {
    const email = String(new FormData(event.currentTarget).get("email") ?? "").trim();
    if (!isValidEmail(email)) {
      event.preventDefault();
      setLocalError("Indiquez un e-mail valide.");
      return;
    }
    setLocalError(null);
  }
  return (
    <AuthDesktopFrame>
      <div className="auth-screen flex min-h-[calc(100dvh-3.5rem)] w-full flex-col px-5 py-10 md:min-h-dvh md:justify-center lg:min-h-dvh lg:justify-start lg:px-16 lg:py-12">
        <div className="mx-auto w-full max-w-md">
          <p className="sr-only">Ringlink</p>
          <h1 className="text-4xl font-semibold tracking-tight">Mot de passe oublié</h1>
          <p className="mt-2 text-base leading-7 text-muted">
            Un e-mail permet de choisir un nouveau mot de passe. C&apos;est aussi le chemin pour un compte créé sans mot de passe.
          </p>
          <form noValidate action={action} onSubmit={validate} className="mt-8 space-y-4">
            <Field label="E-mail">
              <TextInput name="email" type="email" autoComplete="email" />
            </Field>
            {localError || state.error ? <Alert>{localError || state.error}</Alert> : null}
            {state.success ? <Alert tone="success">{state.success}</Alert> : null}
            <Button type="submit" disabled={pending} className="w-full !border-0 !bg-[#F6F1E8] !text-[#121417]">
              {pending ? "Envoi…" : "Recevoir le lien"}
            </Button>
          </form>
          <p className="mt-6 text-center text-sm text-muted">
            <Link href="/connexion" className="underline">
              Retour à la connexion
            </Link>
          </p>
        </div>
      </div>
    </AuthDesktopFrame>
  );
}
