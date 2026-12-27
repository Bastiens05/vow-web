import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AgentAccounts } from "@/components/studio/agent-accounts";
import { StudioShell } from "@/components/studio/studio-shell";
import { vendorSpaceTitle } from "@/lib/domain/vendor-space";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "Comptes confiés" };

export default async function AgentAccountsPage() {
  const session = await requireSession();
  if (session.profile.role !== "vendor") redirect("/espace");
  return (
    <StudioShell
      eyebrow={vendorSpaceTitle(session.vendor?.category ?? null)}
      title="Comptes confiés"
      description="L'agent pourra consulter le mail, la banque professionnelle, les tickets et le portail URSSAF. Toujours soumis à votre vérification."
    >
      <AgentAccounts />
    </StudioShell>
  );
}
