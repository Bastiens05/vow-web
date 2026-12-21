import { redirect } from "next/navigation";
import { preferredCoupleWedding } from "@/lib/domain/access";
import { listMyWeddings } from "@/server/data";
import { getSession } from "@/server/session";

export default async function CoupleAliasPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  const weddings = await listMyWeddings(session.userId);
  const wedding = preferredCoupleWedding(weddings, session.userId);
  redirect(wedding ? `/mariage/${wedding.id}` : "/espace");
}
