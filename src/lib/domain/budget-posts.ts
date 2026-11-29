import { VENDOR_CATEGORIES, categoryLabel, isVendorCategory } from "@/lib/domain/categories";

export type BudgetDepositView = {
  id: string;
  amountCents: number;
  dueOn: string | null;
  paidOn: string | null;
};

export type BudgetPostView = {
  id: string;
  category: string;
  label: string;
  plannedCents: number;
  actualCents: number;
  deposits: BudgetDepositView[];
};

export type BudgetSnapshot = {
  plannedCents: number;
  actualCents: number;
  paidCents: number;
  commitmentCents: number;
  remainingCents: number;
  percent: number;
};

export type OpenDue = {
  postId: string;
  label: string;
  amountCents: number;
  dueOn: string;
};

/** The signed amount once the couple knows it, otherwise the plan. */
export function commitmentCents(post: { plannedCents: number; actualCents: number }): number {
  return post.actualCents > 0 ? post.actualCents : post.plannedCents;
}

export function paidDepositCents(deposits: readonly { amountCents: number; paidOn: string | null }[]): number {
  return deposits.reduce((sum, deposit) => sum + (deposit.paidOn ? deposit.amountCents : 0), 0);
}

export function remainingCents(post: {
  plannedCents: number;
  actualCents: number;
  deposits: readonly { amountCents: number; paidOn: string | null }[];
}): number {
  return Math.max(0, commitmentCents(post) - paidDepositCents(post.deposits));
}

export function budgetSnapshot(posts: readonly BudgetPostView[]): BudgetSnapshot {
  const plannedCents = posts.reduce((sum, post) => sum + post.plannedCents, 0);
  const actualCents = posts.reduce((sum, post) => sum + post.actualCents, 0);
  const paidCents = posts.reduce((sum, post) => sum + paidDepositCents(post.deposits), 0);
  const commitment = posts.reduce((sum, post) => sum + commitmentCents(post), 0);
  const percent = commitment === 0 ? 0 : Math.min(100, Math.round((paidCents / commitment) * 100));
  return {
    plannedCents,
    actualCents,
    paidCents,
    commitmentCents: commitment,
    remainingCents: Math.max(0, commitment - paidCents),
    percent,
  };
}

export function openDues(posts: readonly BudgetPostView[]): OpenDue[] {
  const dues: OpenDue[] = [];
  for (const post of posts) {
    for (const deposit of post.deposits) {
      if (deposit.paidOn || !deposit.dueOn) continue;
      dues.push({ postId: post.id, label: post.label, amountCents: deposit.amountCents, dueOn: deposit.dueOn });
    }
  }
  return dues.sort((a, b) => a.dueOn.localeCompare(b.dueOn) || a.label.localeCompare(b.label, "fr"));
}

function tradeOrder(category: string): number {
  const index = (VENDOR_CATEGORIES as readonly string[]).indexOf(category);
  return index === -1 ? 80 : index;
}

/** One post per trade already on the wedding, skipping posts the couple already has. */
export function missingTradePosts(
  existingCategories: readonly string[],
  trades: readonly string[],
): { category: string; label: string; sortOrder: number }[] {
  const have = new Set(existingCategories.filter((category) => category !== ""));
  const seen = new Set<string>();
  const posts: { category: string; label: string; sortOrder: number }[] = [];
  for (const trade of trades) {
    if (!isVendorCategory(trade) || have.has(trade) || seen.has(trade)) continue;
    seen.add(trade);
    posts.push({ category: trade, label: categoryLabel(trade), sortOrder: tradeOrder(trade) });
  }
  return posts.sort((a, b) => a.sortOrder - b.sortOrder || a.label.localeCompare(b.label, "fr"));
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function parseIsoDate(value: string): string | null {
  const clean = value.trim();
  if (!clean) return null;
  if (!ISO_DATE.test(clean)) return null;
  const [year, month, day] = clean.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return clean;
}
