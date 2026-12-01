import { BudgetBoard, type BudgetRow } from "@/components/wedding/budget-board";
import { BudgetPlanBoard } from "@/components/wedding/budget-plan";
import { Alert } from "@/components/ui/alert";
import { Card } from "@/components/ui/card";
import { committedCents, paidCents } from "@/lib/domain/budget-commit";
import { formatBudgetEuros } from "@/lib/domain/money";
import { categoryLabel, isVendorCategory } from "@/lib/domain/categories";
import { createClient } from "@/lib/supabase/server";
import { getWeddingSpace } from "@/server/data";
import { loadBudgetPlan } from "@/server/actions/budget-posts";

export default async function BudgetPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const space = await getWeddingSpace(id);
  const couple = space.role === "couple" || space.actingAsCouple;
  if (!couple) {
    return (
      <Card>
        <h1 className="font-serif text-4xl font-normal tracking-tight text-ink">Budget</h1>
        <p className="mt-2 text-sm text-muted">Le budget reste chez les mariés. Aucun prestataire ne le lit.</p>
      </Card>
    );
  }
  const supabase = await createClient();
  const [{ data: budget }, { data: lines }, { data: directory }, { data: quotes }, { data: invoices }, { data: payments }, plan] = await Promise.all([
    supabase.from("wedding_budgets").select("total_cents").eq("wedding_id", id).maybeSingle(),
    supabase.from("budget_lines").select("id, label, amount_cents, paid, vendor_user_id, sort_order").eq("wedding_id", id).order("sort_order"),
    supabase.rpc("wedding_directory", { p_wedding_id: id }),
    supabase.from("quotes").select("vendor_id, amount_cents, status").eq("wedding_id", id).in("status", ["accepted", "invoiced"]),
    supabase.from("invoices").select("id, vendor_id, amount_cents, status").eq("wedding_id", id),
    supabase.from("invoice_payments").select("vendor_id, amount_cents").eq("wedding_id", id),
    loadBudgetPlan(id),
  ]);
  const vendors = (directory ?? []).filter((person) => person.member_role === "vendor");
  const mapped = await supabase.rpc("wedding_invoice_vendors", { p_wedding: id });
  let userByProfile = new Map<string, string>();
  if (!mapped.error && mapped.data) {
    userByProfile = new Map(mapped.data.map((row) => [row.vendor_id, row.user_id]));
  } else if (vendors.length > 0) {
    const { data: profiles } = await supabase
      .from("vendor_profiles")
      .select("id, user_id")
      .in("user_id", vendors.map((person) => person.user_id));
    userByProfile = new Map((profiles ?? []).map((profile) => [profile.id, profile.user_id]));
  }
  const quoted = new Map<string, number>();
  for (const quote of quotes ?? []) {
    const userId = userByProfile.get(quote.vendor_id);
    if (!userId) continue;
    quoted.set(userId, (quoted.get(userId) ?? 0) + quote.amount_cents);
  }
  const invoiced = new Map<string, number>();
  for (const invoice of invoices ?? []) {
    if (invoice.status === "void") continue;
    const userId = userByProfile.get(invoice.vendor_id);
    if (!userId) continue;
    invoiced.set(userId, (invoiced.get(userId) ?? 0) + invoice.amount_cents);
  }
  const settled = new Map<string, number>();
  for (const payment of payments ?? []) {
    const userId = userByProfile.get(payment.vendor_id);
    if (!userId) continue;
    settled.set(userId, (settled.get(userId) ?? 0) + payment.amount_cents);
  }
  const usedVendors = new Set<string>();
  const rows: BudgetRow[] = [];
  for (const person of vendors) {
    const line = (lines ?? []).find((item) => item.vendor_user_id === person.user_id);
    const trade = person.category && isVendorCategory(person.category) ? categoryLabel(person.category) : "Prestataire";
    usedVendors.add(person.user_id);
    const amount = committedCents({
      lineCents: line?.amount_cents ?? null,
      quoteCents: quoted.get(person.user_id) ?? 0,
      invoiceCents: invoiced.get(person.user_id) ?? 0,
    });
    rows.push({
      key: person.user_id,
      id: line?.id ?? null,
      label: person.business_name || person.full_name || trade,
      trade,
      euros: amount / 100,
      paid: line?.paid ?? false,
      paidCents: paidCents({
        committed: amount,
        invoiceCents: invoiced.get(person.user_id) ?? 0,
        paymentCents: settled.get(person.user_id) ?? 0,
        linePaid: false,
      }),
      vendorUserId: person.user_id,
    });
  }
  for (const [userId, cents] of invoiced) {
    if (usedVendors.has(userId)) continue;
    usedVendors.add(userId);
    rows.push({
      key: userId,
      id: null,
      label: "Facture",
      trade: "Prestataire",
      euros: cents / 100,
      paid: false,
      paidCents: Math.min(settled.get(userId) ?? 0, cents),
      vendorUserId: userId,
    });
  }
  for (const line of lines ?? []) {
    if (line.vendor_user_id && usedVendors.has(line.vendor_user_id)) continue;
    rows.push({
      key: line.id,
      id: line.id,
      label: line.label,
      trade: "",
      euros: line.amount_cents / 100,
      paid: line.paid,
      vendorUserId: line.vendor_user_id,
    });
  }
  const invoiceRows = rows.filter((row) => row.vendorUserId);
  const dueCents = invoiceRows.reduce((sum, row) => {
    const amount = Math.round(row.euros * 100);
    const settled = row.paidCents ?? (row.paid ? amount : 0);
    return sum + Math.max(0, amount - settled);
  }, 0);
  return (
    <div className="grid min-w-0 max-w-full gap-8 overflow-x-hidden pb-[calc(var(--vow-tab-clearance)+1.5rem)]">
      <header>
        <h1 className="font-serif text-4xl font-normal tracking-tight text-ink sm:text-5xl">Budget</h1>
        <p className="mt-1 text-sm text-muted">Visible seulement par vous. Aucun prestataire ne lit ces montants.</p>
        <a href="#factures" className="mt-4 inline-flex min-h-11 items-center rounded-full border border-line bg-paper px-4 text-sm no-underline">
          {invoiceRows.length === 0 ? "Aucune facture" : `${invoiceRows.length} facture${invoiceRows.length > 1 ? "s" : ""} · ${formatBudgetEuros(dueCents)} à régler`}
        </a>
      </header>
      {plan.pending ? (
        <Alert tone="info">Les postes par métier seront enregistrés dès que la base aura été mise à jour.</Alert>
      ) : (
        <BudgetPlanBoard weddingId={id} posts={plan.posts} suggestions={plan.suggestions} />
      )}
      {rows.some((row) => !row.vendorUserId) ? (
        <section className="grid min-w-0 gap-3">
          <h2 className="text-lg font-semibold tracking-tight">Autres postes</h2>
          <BudgetBoard weddingId={id} totalCents={0} rows={rows.filter((row) => !row.vendorUserId)} linesOnly />
        </section>
      ) : null}
      <section id="factures" className="grid min-w-0 scroll-mt-24 gap-3">
        <h2 className="text-lg font-semibold tracking-tight">Factures des prestataires</h2>
        <p className="text-sm text-muted">Devis acceptés et factures. Toujours privé.</p>
        <BudgetBoard weddingId={id} totalCents={budget?.total_cents ?? 0} rows={invoiceRows} />
      </section>
    </div>
  );
}
