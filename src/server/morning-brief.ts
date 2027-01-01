import { daysBetween, morningBriefLines, quoteAwaitsCoupleSignature, quoteDossierHref, type BriefLine } from "@/lib/domain/morning-brief";
import { todayIso, weddingTitle } from "@/lib/domain/format";
import { createClient } from "@/lib/supabase/server";
import { listInbox } from "@/server/data";
import { listMyWeddings } from "@/server/data";

export async function loadMorningBrief(userId: string, vendorId: string): Promise<BriefLine[]> {
  const supabase = await createClient();
  const today = todayIso();
  const weddings = (await listMyWeddings(userId)).filter((wedding) => !wedding.is_demo);
  const ids = weddings.map((wedding) => wedding.id);
  const weekAgo = new Date(`${today}T00:00:00Z`);
  weekAgo.setUTCDate(weekAgo.getUTCDate() - 7);
  const [{ data: invoices }, { data: deposits }, { data: quotes }, { data: deliveries }, inbox] = await Promise.all([
    ids.length
      ? supabase.from("invoices").select("id, status, due_on, title").eq("vendor_id", vendorId).in("wedding_id", ids)
      : Promise.resolve({ data: [] }),
    supabase.from("deposits").select("id, status, due_on").eq("vendor_id", vendorId),
    ids.length
      ? supabase.from("quotes").select("id, status, wedding_id").eq("vendor_id", vendorId).in("wedding_id", ids)
      : Promise.resolve({ data: [] }),
    supabase.from("deliveries").select("id, created_at").eq("vendor_id", vendorId).gte("created_at", weekAgo.toISOString()),
    listInbox(userId),
  ]);
  const overdueInvoices = (invoices ?? []).filter(
    (invoice) => invoice.status !== "paid" && invoice.due_on && invoice.due_on < today && !/avoir/i.test(invoice.title),
  ).length;
  const overdueDeposits = (deposits ?? []).filter((deposit) => deposit.status !== "paid" && deposit.due_on < today).length;
  const waitingRequests = inbox.filter((thread) => thread.unread).length;
  const weddingIds = new Set(ids);
  const waitingQuotes = (quotes ?? []).filter((quote) => quoteAwaitsCoupleSignature(quote, weddingIds));
  const quotesWaiting = waitingQuotes.length;
  const firstWaiting = waitingQuotes[0];
  const next = weddings
    .filter((wedding) => wedding.wedding_date != null && wedding.wedding_date > today)
    .sort((a, b) => (a.wedding_date ?? "").localeCompare(b.wedding_date ?? ""))[0];
  return morningBriefLines({
    today,
    overdueInvoices,
    overdueDeposits,
    waitingRequests,
    quotesWaiting,
    quoteHref: firstWaiting?.wedding_id ? quoteDossierHref(firstWaiting.wedding_id, firstWaiting.id) : undefined,
    nextWedding: next
      ? {
          id: next.id,
          title: weddingTitle(next.partner_one_name, next.partner_two_name),
          date: next.wedding_date ?? "",
          days: daysBetween(today, next.wedding_date ?? today),
        }
      : null,
    contentThisWeek: (deliveries ?? []).length,
  });
}
