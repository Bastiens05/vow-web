import { redirect } from "next/navigation";
import { getSession } from "@/server/session";

export default async function DashboardAliasPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  redirect("/espace");
}
