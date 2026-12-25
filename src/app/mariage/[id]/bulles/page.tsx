import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { categoryLabel, isVendorCategory } from "@/lib/domain/categories";
import { unpaidDocumentCents } from "@/lib/domain/bubble";
import { remainingCents, type BudgetPostView } from "@/lib/domain/budget-posts";
import { formatBudgetEuros } from "@/lib/domain/money";
import { createClient } from "@/lib/supabase/server";
import { getWeddingSpace } from "@/server/data";

export const metadata: Metadata = { title: "Documents" };

export default async function BubblesPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const space = await getWeddingSpace(id);
  const couple = space.role === "couple" || space.actingAsCouple;
  if (!couple && space.session.profile.role === "vendor") {
    redirect(`/mariage/${id}/bulle/${space.session.userId}`);
  }
  const supabase = await createClient();
  const [{ data }, documents, posts, deposits] = await Promise.all([
    supabase.rpc("wedding_directory", { p_wedding_id: id }),
    supabase.from("bubble_documents").select("vendor_user_id, status, amount_cents").eq("wedding_id", id),
    supabase.from("budget_posts").select("id, category, label, planned_cents, actual_cents").eq("wedding_id", id),
    supabase.from("budget_deposits").select("post_id, amount_cents, paid_on").eq("wedding_id", id),
  ]);
  const vendors = (data ?? []).filter((person) => person.member_role === "vendor");
  const budgetByCategory = new Map<string, number>();
  for (const post of posts.data ?? []) {
    const view: BudgetPostView = {
      id: post.id,
      category: post.category,
      label: post.label,
      plannedCents: post.planned_cents,
      actualCents: post.actual_cents,
      deposits: (deposits.data ?? [])
        .filter((deposit) => deposit.post_id === post.id)
        .map((deposit) => ({ id: deposit.post_id, amountCents: deposit.amount_cents, dueOn: null, paidOn: deposit.paid_on })),
    };
    budgetByCategory.set(post.category, (budgetByCategory.get(post.category) ?? 0) + remainingCents(view));
  }
  return (
    <div className="grid gap-3">
      <h2 className="text-3xl font-semibold tracking-tight">Documents</h2>
      <p className="text-sm text-muted">Un espace par prestataire. Vous n&apos;y mettez que ce qui le concerne. Le reste du poste renvoie au budget.</p>
      {couple ? (
        <Link href={`/mariage/${id}/budget`} className="inline-flex min-h-11 items-center text-sm underline">
          Ouvrir le budget
        </Link>
      ) : null}
      {vendors.length === 0 ? <p className="text-sm text-muted">Aucun prestataire pour l&apos;instant.</p> : null}
      {vendors.map((person) => {
        const trade = person.category && isVendorCategory(person.category) ? categoryLabel(person.category) : "Prestataire";
        const mine = (documents.data ?? []).filter((document) => document.vendor_user_id === person.user_id);
        const unpaid = unpaidDocumentCents(mine.map((document) => ({ status: document.status, amountCents: document.amount_cents })));
        const budgetRemaining = person.category ? budgetByCategory.get(person.category) ?? null : null;
        return (
          <Link
            key={person.user_id}
            href={`/mariage/${id}/bulle/${person.user_id}`}
            className="rounded-3xl border border-line bg-paper px-5 py-5 transition active:scale-[0.99]"
          >
            <p className="text-xs uppercase tracking-[0.16em] text-muted">{trade}</p>
            <p className="mt-1 text-xl font-semibold tracking-tight">{person.business_name || person.full_name}</p>
            <p className="mt-2 text-sm text-muted">
              {mine.length} document{mine.length > 1 ? "s" : ""}
              {unpaid > 0 ? ` · ${formatBudgetEuros(unpaid)} non soldés` : ""}
              {budgetRemaining !== null ? ` · reste du poste ${formatBudgetEuros(budgetRemaining)}` : ""}
            </p>
          </Link>
        );
      })}
    </div>
  );
}
