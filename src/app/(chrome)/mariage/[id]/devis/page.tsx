import { redirect } from "next/navigation";
import DossiersPage from "@/app/(chrome)/dossiers/page";
import { getWeddingSpace } from "@/server/data";

export default async function WeddingQuotePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const space = await getWeddingSpace(id);
  if (space.actingAsCouple) redirect(`/mariage/${id}/documents`);
  return (
    <DossiersPage
      searchParams={Promise.resolve({ mariage: id })}
    />
  );
}
