import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PixiesetImport } from "@/components/wedding/pixieset-import";
import { weddingTitle } from "@/lib/domain/format";
import { listMyWeddings } from "@/server/data";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "Import Pixieset" };

export default async function PixiesetImportPage() {
  const session = await requireSession();
  if (session.profile.role !== "vendor") redirect("/espace");
  const weddings = (await listMyWeddings(session.userId))
    .filter((wedding) => !wedding.is_demo)
    .map((wedding) => ({
      id: wedding.id,
      title: weddingTitle(wedding.partner_one_name, wedding.partner_two_name),
    }));
  return <PixiesetImport weddings={weddings} />;
}
