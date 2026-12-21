import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui/button";
import { SignOutButton } from "@/components/layout/sign-out-button";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "Compte" };

export default async function AccountPage() {
  const session = await requireSession();
  const vendor = session.profile.role === "vendor";
  return (
    <div className="mx-auto w-full max-w-lg px-5 py-8">
      <PageHeader eyebrow="Compte" title={session.profile.full_name || "Votre compte"} description={session.profile.email} />
      <Card className="space-y-4">
        <p className="text-sm text-muted">{vendor ? "Compte prestataire" : "Compte couple"}</p>
        <ThemeToggle labeled />
        {vendor ? (
          <ButtonLink href="/espace/profil" variant="secondary">
            Modifier la vitrine
          </ButtonLink>
        ) : null}
        <SignOutButton />
      </Card>
    </div>
  );
}
