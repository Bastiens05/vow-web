import type { Metadata } from "next";
import { VaultBoard } from "@/components/wedding/vault-board";
import { ReceivedVault } from "@/components/wedding/shared-vault";
import { HashScroll } from "@/components/ui/hash-scroll";
import { Alert } from "@/components/ui/alert";
import { VAULT_CHECKLIST } from "@/lib/domain/vault";
import { createClient } from "@/lib/supabase/server";
import { getWeddingSpace } from "@/server/data";
import { notFound } from "next/navigation";

export const metadata: Metadata = { title: "Coffre-fort" };
export const dynamic = "force-dynamic";

export default async function VaultPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const space = await getWeddingSpace(id);
  if (space.role !== "couple" && !space.actingAsCouple) notFound();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("vault_items")
    .select("id, kind, label, file_name, storage_path, owner_id")
    .eq("wedding_id", id)
    .order("created_at", { ascending: false });
  const stored = await Promise.all(
    (data ?? []).map(async (row) => {
      const signed = row.storage_path
        ? await supabase.storage.from("wedding-documents").createSignedUrl(row.storage_path, 60 * 30)
        : { data: null };
      return { id: row.id, kind: row.kind, label: row.label, file_name: row.file_name, url: signed.data?.signedUrl ?? null };
    }),
  );
  return (
    <div id="pieces" className="mx-auto grid w-full max-w-3xl scroll-mt-24 gap-4">
      <HashScroll />
      <p className="max-w-xl text-sm leading-6 text-muted">
        Vos pièces, et uniquement les fichiers qu&apos;un prestataire vous a partagés.
      </p>
      {error ? <Alert>{error.message}</Alert> : null}
      <VaultBoard weddingId={id} userId={space.session.userId} checklist={VAULT_CHECKLIST} stored={stored} />
      <ReceivedVault weddingId={id} userId={space.session.userId} today={new Date().toISOString().slice(0, 10)} />
    </div>
  );
}
