import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "URSSAF" };

export default async function UrssafPage() {
  const session = await requireSession();
  if (session.profile.role !== "vendor") redirect("/espace");
  redirect("/comptabilite#urssaf");
}
