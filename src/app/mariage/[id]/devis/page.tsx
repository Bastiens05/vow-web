import { redirect } from "next/navigation";
import { getWeddingSpace } from "@/server/data";

export default async function WeddingQuoteRedirect({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const space = await getWeddingSpace(id);
  if (space.actingAsCouple) redirect(`/mariage/${id}/documents`);
  redirect(`/dossiers?mariage=${id}`);
}
