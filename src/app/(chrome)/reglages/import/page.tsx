import { ClientImportWizard } from "@/components/settings/client-import-wizard";
import { lastClientImport } from "@/server/client-import";
import { requireSession } from "@/server/session";
import { redirect } from "next/navigation";

export default async function ImportPage() {
  const session = await requireSession();
  if (session.profile.role !== "vendor") redirect("/espace");
  const last = await lastClientImport();
  return <ClientImportWizard lastImport={last ? { status: last.status, created_at: last.created_at } : null} />;
}
