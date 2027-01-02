import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { FollowupSettings } from "@/components/settings/followup-settings";
import { loadFollowupSettings } from "@/server/followups";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "Relances automatiques" };

export default async function FollowupSettingsPage() {
  const session = await requireSession();
  if (session.profile.role !== "vendor") redirect("/espace");
  return <FollowupSettings initial={await loadFollowupSettings()} />;
}
