import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { subscriptionGate } from "@/lib/domain/billing";
import { sessionAccess } from "@/server/access";
import { getSession } from "@/server/session";

export async function BillingGate({ children }: { children: React.ReactNode }) {
  const path = (await headers()).get("x-vow-path") ?? "";
  const session = await getSession();
  if (!session || session.profile.role !== "vendor") return children;

  const access = sessionAccess(session);

  if (!access.allowed && subscriptionGate(path)) redirect("/abonnement");

  return children;
}
