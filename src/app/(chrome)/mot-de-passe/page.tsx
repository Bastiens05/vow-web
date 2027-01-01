import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { RinglinkAuthShell } from "@/components/auth/ringlink-auth-shell";
import { NewPasswordForm } from "@/app/(chrome)/mot-de-passe/form";
import { getSession } from "@/server/session";

export const metadata: Metadata = { title: "Nouveau mot de passe" };

export default async function NewPasswordPage() {
  const session = await getSession();
  if (!session) redirect("/mot-de-passe-oublie");
  return (
    <RinglinkAuthShell>
      <h1>Nouveau mot de passe</h1>
      <p className="rl-login-intro">Choisissez un mot de passe d&apos;au moins 8 caractères.</p>
      <div className="rl-auth-form">
        <NewPasswordForm />
      </div>
    </RinglinkAuthShell>
  );
}
