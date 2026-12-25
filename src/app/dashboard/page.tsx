import { redirect } from "next/navigation";
import { nextVendorWedding } from "@/lib/domain/next-wedding";
import { todayIso } from "@/lib/domain/format";
import { listMyWeddings } from "@/server/data";
import { getSession } from "@/server/session";
import EspacePage from "@/app/espace/page";
import { weddingListRequested } from "@/lib/domain/wedding-list";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ all?: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/login");
  const query = await searchParams;
  if (session.profile.role === "vendor" && !weddingListRequested(query.all)) {
    const weddings = await listMyWeddings(session.userId);
    const next = nextVendorWedding(weddings, todayIso());
    if (next) redirect(`/mariage/${next.id}`);
  }
  if (session.profile.role === "couple") redirect("/espace");
  return <EspacePage searchParams={Promise.resolve({ all: "1" })} />;
}
