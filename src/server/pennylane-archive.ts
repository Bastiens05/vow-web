import type { PennylaneRow } from "@/lib/domain/pennylane-import";
import { createClient } from "@/lib/supabase/server";

const PREFIX = "Pennylane · ";

export async function loadPennylaneArchive(vendorId: string): Promise<PennylaneRow[]> {
  const supabase = await createClient();
  const dedicated = await supabase.from("pennylane_archives" as never).select("*").eq("vendor_id", vendorId);
  if (!dedicated.error && Array.isArray(dedicated.data)) {
    return (dedicated.data as Record<string, unknown>[]).map((row) => ({
      kind: row.kind === "devis" || row.kind === "avoir" ? row.kind : "facture",
      numberLabel: String(row.number_label ?? ""),
      number: Number(row.number ?? 0),
      issuedOn: String(row.issued_on ?? ""),
      client: String(row.client_name ?? ""),
      amountCents: Number(row.amount_cents ?? 0),
    }));
  }
  const { data } = await supabase.from("vendor_document_templates").select("title, note").eq("vendor_id", vendorId).like("title", `${PREFIX}%`);
  return (data ?? []).flatMap((row) => {
    try {
      return [JSON.parse(row.note) as PennylaneRow];
    } catch {
      return [];
    }
  });
}

export async function savePennylaneArchive(vendorId: string, rows: PennylaneRow[]): Promise<void> {
  const supabase = await createClient();
  const dedicated = await supabase.from("pennylane_archives" as never).select("id").eq("vendor_id", vendorId).limit(1);
  if (!dedicated.error) {
    await supabase.from("pennylane_archives" as never).delete().eq("vendor_id", vendorId);
    if (rows.length) {
      await supabase.from("pennylane_archives" as never).insert(
        rows.map((row) => ({
          vendor_id: vendorId,
          kind: row.kind,
          number_label: row.numberLabel,
          number: row.number,
          issued_on: row.issuedOn || null,
          client_name: row.client,
          amount_cents: row.amountCents,
        })) as never,
      );
    }
    return;
  }
  await supabase.from("vendor_document_templates").delete().eq("vendor_id", vendorId).like("title", `${PREFIX}%`);
  if (rows.length === 0) return;
  await supabase.from("vendor_document_templates").insert(
    rows.map((row, index) => ({
      vendor_id: vendorId,
      title: `${PREFIX}${row.numberLabel}`.slice(0, 120),
      note: JSON.stringify(row).slice(0, 500),
      required: false,
      position: 8000 + index,
    })),
  );
}
