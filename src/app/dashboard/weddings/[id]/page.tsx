import { redirect } from "next/navigation";

export default async function DashboardWeddingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect(`/mariage/${id}`);
}
