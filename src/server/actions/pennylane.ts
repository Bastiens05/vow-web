"use server";

import { revalidatePath } from "next/cache";
import { lastPennylaneNumber, nextInvoiceNumberCheck, parsePennylaneCsv } from "@/lib/domain/pennylane-import";
import { createClient } from "@/lib/supabase/server";
import { loadPennylaneArchive, savePennylaneArchive } from "@/server/pennylane-archive";
import { requireSession } from "@/server/session";
import type { ActionState } from "@/server/actions/auth";

export async function importPennylane(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireSession();
  if (!session.vendor) return { error: "Réservé aux prestataires." };
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Choisissez l'export CSV Pennylane." };
  const name = file.name.toLowerCase();
  if (name.endsWith(".pdf")) {
    return { error: "Le PDF est conservé comme pièce jointe plus tard. Importez d'abord l'export CSV des factures et devis." };
  }
  const rows = parsePennylaneCsv(await file.text());
  if (rows.length === 0) return { error: "Aucune ligne lisible. Colonnes attendues : numéro, date, client, montant." };
  await savePennylaneArchive(session.vendor.id, rows);
  revalidatePath("/comptabilite");
  revalidatePath("/reglages");
  return { success: `${rows.length} pièce${rows.length > 1 ? "s" : ""} importée${rows.length > 1 ? "s" : ""}, en lecture seule.` };
}

export async function saveNextInvoiceNumber(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireSession();
  if (!session.vendor) return { error: "Réservé aux prestataires." };
  const requested = Number(String(formData.get("next") ?? ""));
  const supabase = await createClient();
  const [{ data: invoices }, archive] = await Promise.all([
    supabase.from("invoices").select("number").eq("vendor_id", session.vendor.id).order("number", { ascending: false }).limit(1),
    loadPennylaneArchive(session.vendor.id),
  ]);
  const lastIssued = invoices?.[0]?.number ?? 0;
  const lastImported = lastPennylaneNumber(archive, "facture");
  const problem = nextInvoiceNumberCheck({ requested, lastIssued, lastImported });
  if (problem) return { error: problem };
  const rpc = await supabase.rpc("set_next_invoice_number" as never, { p_next: requested } as never);
  if (rpc.error) {
    return { error: "Le prochain numéro est contrôlé. Il s'appliquera dès que la migration du compteur sera en place." };
  }
  revalidatePath("/reglages");
  return { success: `Prochaine facture : ${requested}.` };
}
