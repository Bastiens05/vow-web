import { todayIso, weddingTitle } from "@/lib/domain/format";
import { vatThresholdView } from "@/lib/domain/vat-threshold";
import { createClient } from "@/lib/supabase/server";
import { listMyWeddings } from "@/server/data";
import type { SessionProfile } from "@/server/session";
import { tradeFromVendor } from "@/trades";
import { categoryLabel, isVendorCategory } from "@/lib/domain/categories";

/** Snapshot limité aux lignes du prestataire connecté. */
export async function vendorAgentContext(session: SessionProfile): Promise<string> {
  if (!session.vendor) return "Aucune activité.";
  const vendorId = session.vendor.id;
  const supabase = await createClient();
  const weddings = (await listMyWeddings(session.userId)).filter((wedding) => !wedding.is_demo);
  const ids = weddings.map((wedding) => wedding.id);
  const today = todayIso();
  const month = today.slice(0, 7);
  const year = today.slice(0, 4);
  const [{ data: quotes }, { data: invoices }, { data: payments }, { data: leads }, { data: deliveries }] = await Promise.all([
    supabase.from("quotes").select("title, status, amount_cents, wedding_id").eq("vendor_id", vendorId),
    supabase.from("invoices").select("title, status, amount_cents, due_on, wedding_id").eq("vendor_id", vendorId),
    supabase.from("invoice_payments").select("amount_cents, paid_on").eq("vendor_id", vendorId),
    supabase.from("leads").select("full_names, status, message").eq("vendor_id", vendorId),
    supabase.from("deliveries").select("title, created_at, wedding_id").eq("vendor_id", vendorId).order("created_at", { ascending: false }).limit(5),
  ]);
  const titles = new Map(weddings.map((wedding) => [wedding.id, weddingTitle(wedding.partner_one_name, wedding.partner_two_name)]));
  const collectedMonth = (payments ?? []).filter((row) => row.paid_on.startsWith(month)).reduce((sum, row) => sum + row.amount_cents, 0);
  const currentYear = (payments ?? []).filter((row) => row.paid_on.startsWith(year)).reduce((sum, row) => sum + row.amount_cents, 0) / 100;
  const previousYear =
    (payments ?? []).filter((row) => row.paid_on.startsWith(String(Number(year) - 1))).reduce((sum, row) => sum + row.amount_cents, 0) / 100;
  const vat = vatThresholdView({
    previousYearEuros: previousYear,
    currentYearEuros: currentYear,
    createdAt: session.vendor.created_at,
    today,
  });
  const unpaid = (invoices ?? [])
    .filter((invoice) => invoice.status !== "paid" && !/avoir/i.test(invoice.title))
    .map((invoice) => `${titles.get(invoice.wedding_id) ?? "Client"} · ${invoice.title} · ${(invoice.amount_cents / 100).toFixed(2)} € · échéance ${invoice.due_on ?? "—"}`);
  const trade = tradeFromVendor(session.vendor);
  const category = session.vendor.category && isVendorCategory(session.vendor.category) ? categoryLabel(session.vendor.category) : "Prestataire";
  return [
    `Prestataire : ${session.vendor.business_name}.`,
    trade.photoModules ? null : `Métier : ${category}.`,
    trade.photoModules ? null : `Vocabulaire : ${trade.ai.vocabulary.join(", ")}.`,
    `Mariages : ${weddings.map((wedding) => `${weddingTitle(wedding.partner_one_name, wedding.partner_two_name)} ${wedding.wedding_date}`).join(" ; ") || "aucun"}.`,
    `Devis : ${(quotes ?? []).map((quote) => `${titles.get(quote.wedding_id) ?? ""} ${quote.title} ${quote.status} ${quote.amount_cents / 100} €`).join(" ; ") || "aucun"}.`,
    `Factures non payées : ${unpaid.join(" ; ") || "aucune"}.`,
    `Encaissé ce mois : ${(collectedMonth / 100).toFixed(2)} €.`,
    `Seuil de TVA : ${vat.percent} % de ${vat.thresholdEuros} €. Année en cours ${vat.currentYearEuros} €.`,
    `Demandes : ${(leads ?? []).map((lead) => `${lead.full_names} ${lead.status}`).join(" ; ") || "aucune"}.`,
    `Livraisons : ${(deliveries ?? []).map((delivery) => `${delivery.title} ${delivery.created_at.slice(0, 10)} ${titles.get(delivery.wedding_id) ?? ""}`).join(" ; ") || "aucune"}.`,
    `Mariages connus : ${ids.length}.`,
  ].filter(Boolean).join("\n");
}
