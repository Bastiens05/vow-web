import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AgentWorkspace } from "@/components/studio/agent-workspace";
import { StudioShell } from "@/components/studio/studio-shell";
import { Card } from "@/components/ui/card";
import { AGENT_ALWAYS, AGENT_ROLE, AGENT_SCOPE, isPhotoTrade } from "@/lib/domain/agent-preview";
import { vendorSpaceTitle } from "@/lib/domain/vendor-space";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "Agent" };

export default async function AgentPage() {
  const session = await requireSession();
  if (session.profile.role !== "vendor") redirect("/espace");
  const category = session.vendor?.category ?? null;
  const photo = isPhotoTrade(category);
  return (
    <StudioShell
      eyebrow={photo ? vendorSpaceTitle(category) : "Espace prestataire"}
      title="Agent"
      description={AGENT_ROLE}
    >
      <Card className="mb-4">
        <h2 className="text-xl font-semibold tracking-tight">Activité en cours</h2>
        <p className="mt-2 text-sm leading-6 text-muted">{AGENT_ALWAYS}</p>
        <ul className="mt-4 flex flex-wrap gap-2">
          {AGENT_SCOPE.filter((item) => photo || item !== "Galeries").map((item) => (
            <li
              key={item}
              className="rounded-full border border-line px-3 py-1 text-sm text-ink"
            >
              {item}
            </li>
          ))}
        </ul>
      </Card>
      <AgentWorkspace photo={photo} />
    </StudioShell>
  );
}
