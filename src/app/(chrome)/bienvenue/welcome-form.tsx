"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { RinglinkAuthShell } from "@/components/auth/ringlink-auth-shell";
import { AddressInput } from "@/components/ui/address-input";
import { Alert } from "@/components/ui/alert";
import { LogoField } from "@/components/account/settings-forms";
import { VENDOR_CATEGORIES, categoryLabel, type VendorCategory } from "@/lib/domain/categories";
import { completeVendor } from "@/server/actions/auth";

export function WelcomeForm({ logo, userId, logoPath }: { logo: boolean; userId: string; logoPath: string | null }) {
  const [category, setCategory] = useState<VendorCategory>("photographer");
  const [state, action, pending] = useActionState(completeVendor, {});
  if (logo) {
    return (
      <RinglinkAuthShell>
        <h1>Votre logo</h1>
        <p className="rl-login-intro">Facultatif. Vous pourrez le changer plus tard.</p>
        <div className="rl-auth-form">
          <LogoField userId={userId} logoPath={logoPath} />
        </div>
        <Link href="/espace" className="rl-bubble rl-login-submit">
          Continuer
        </Link>
      </RinglinkAuthShell>
    );
  }
  return (
    <RinglinkAuthShell>
      <h1>Votre activité</h1>
      <p className="rl-login-intro">Le nom, le métier et la ville. Le reste viendra après.</p>
      <form action={action} className="rl-auth-form">
        <div className="flex flex-wrap gap-2">
          {VENDOR_CATEGORIES.map((value) => (
            <button
              key={value}
              type="button"
              className={value === category ? "auth-chip auth-chip-on" : "auth-chip"}
              onClick={() => setCategory(value)}
            >
              {categoryLabel(value)}
            </button>
          ))}
        </div>
        <input type="hidden" name="category" value={category} />
        <label className="grid gap-2 text-sm">
          Nom de l&apos;activité
          <input
            name="business_name"
            autoFocus
            autoComplete="organization"
            required
            minLength={2}
            className="auth-field min-h-14 rounded-2xl border border-line bg-paper px-4 text-lg text-ink outline-none focus:border-ink"
            placeholder="Atelier Lumière"
          />
        </label>
        <label className="grid gap-2 text-sm">
          Ville
          <AddressInput
            name="city"
            required
            mode="city"
            placeholder="Bordeaux"
            className="auth-field min-h-14 rounded-2xl px-4 text-lg"
          />
        </label>
        {state.error ? <Alert>{state.error}</Alert> : null}
        <button type="submit" className="auth-primary" disabled={pending}>
          {pending ? "Enregistrement…" : "Continuer"}
        </button>
      </form>
      <p className="rl-login-legal">
        <Link href="/cgu">CGU</Link>
        {" · "}
        <Link href="/confidentialite">Confidentialité</Link>
        {" · "}
        <Link href="/mentions-legales">Mentions légales</Link>
      </p>
    </RinglinkAuthShell>
  );
}
