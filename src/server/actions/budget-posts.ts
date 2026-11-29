"use server";

import { revalidatePath } from "next/cache";
import { categoryLabel, isVendorCategory } from "@/lib/domain/categories";
import {
  missingTradePosts,
  parseIsoDate,
  type BudgetDepositView,
  type BudgetPostView,
} from "@/lib/domain/budget-posts";
import { eurosToCents } from "@/lib/domain/money";
import { todayIso } from "@/lib/domain/format";
import { messageFromError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/server/actions/auth";
import { getWeddingSpace } from "@/server/data";

const PENDING = "Le budget par métier sera enregistré dès que la base aura été mise à jour.";
const MAX_CENTS = 100_000_000;

function relationMissing(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  const message = error.message ?? "";
  return (
    error.code === "42P01" ||
    error.code === "PGRST205" ||
    (/budget_posts|budget_deposits/i.test(message) && /schema cache|does not exist|could not find/i.test(message))
  );
}

async function coupleClient(weddingId: string) {
  const space = await getWeddingSpace(weddingId);
  if (!(space.role === "couple" || space.actingAsCouple)) return null;
  return createClient();
}

function path(weddingId: string) {
  revalidatePath(`/mariage/${weddingId}/budget`);
}

function centsFrom(value: string): number | null {
  const cents = eurosToCents(value);
  if (cents === null || cents > MAX_CENTS) return null;
  return cents;
}

export async function loadBudgetPlan(weddingId: string): Promise<{
  posts: BudgetPostView[];
  suggestions: { category: string; label: string }[];
  pending: boolean;
}> {
  const supabase = await coupleClient(weddingId);
  if (!supabase) return { posts: [], suggestions: [], pending: false };
  const [postsResult, depositsResult, directory] = await Promise.all([
    supabase.from("budget_posts").select("id, category, label, planned_cents, actual_cents, sort_order").eq("wedding_id", weddingId).order("sort_order"),
    supabase.from("budget_deposits").select("id, post_id, amount_cents, due_on, paid_on").eq("wedding_id", weddingId),
    supabase.rpc("wedding_directory", { p_wedding_id: weddingId }),
  ]);
  if (relationMissing(postsResult.error) || relationMissing(depositsResult.error)) {
    return { posts: [], suggestions: [], pending: true };
  }
  if (postsResult.error) return { posts: [], suggestions: [], pending: false };
  const trades = (directory.data ?? []).filter((person) => person.member_role === "vendor").map((person) => person.category ?? "");
  let rows = postsResult.data ?? [];
  if (rows.length === 0) {
    const created = missingTradePosts([], trades);
    if (created.length > 0) {
      const { error } = await supabase.from("budget_posts").insert(
        created.map((post) => ({
          wedding_id: weddingId,
          category: post.category,
          label: post.label,
          planned_cents: 0,
          actual_cents: 0,
          sort_order: post.sortOrder,
        })),
      );
      if (!error || error.code === "23505") {
        const again = await supabase
          .from("budget_posts")
          .select("id, category, label, planned_cents, actual_cents, sort_order")
          .eq("wedding_id", weddingId)
          .order("sort_order");
        if (!again.error && again.data) rows = again.data;
      }
    }
  }
  const deposits = new Map<string, BudgetDepositView[]>();
  for (const deposit of depositsResult.data ?? []) {
    const list = deposits.get(deposit.post_id) ?? [];
    list.push({
      id: deposit.id,
      amountCents: deposit.amount_cents,
      dueOn: deposit.due_on,
      paidOn: deposit.paid_on,
    });
    deposits.set(deposit.post_id, list);
  }
  const posts: BudgetPostView[] = rows.map((row) => ({
    id: row.id,
    category: row.category,
    label: row.label,
    plannedCents: row.planned_cents,
    actualCents: row.actual_cents,
    deposits: deposits.get(row.id) ?? [],
  }));
  const suggestions = missingTradePosts(
    posts.map((post) => post.category),
    trades,
  ).map((post) => ({ category: post.category, label: post.label }));
  return { posts, suggestions, pending: false };
}

export async function addBudgetPost(
  weddingId: string,
  input: { label?: string; category?: string },
): Promise<ActionState> {
  const supabase = await coupleClient(weddingId);
  if (!supabase) return { error: "Réservé aux mariés." };
  const category = input.category && isVendorCategory(input.category) ? input.category : "";
  const label = (category ? categoryLabel(category) : (input.label ?? "")).trim().slice(0, 80);
  if (label.length < 1) return { error: "Donnez un nom au poste." };
  const { count } = await supabase.from("budget_posts").select("id", { count: "exact", head: true }).eq("wedding_id", weddingId);
  const { error } = await supabase.from("budget_posts").insert({
    wedding_id: weddingId,
    category,
    label,
    planned_cents: 0,
    actual_cents: 0,
    sort_order: Math.min(200, category ? missingTradePosts([], [category])[0]?.sortOrder ?? 100 : 100 + (count ?? 0)),
  });
  if (error) {
    if (error.code === "23505") return { error: "Ce poste existe déjà." };
    return { error: relationMissing(error) ? PENDING : messageFromError(error) };
  }
  path(weddingId);
  return { success: "Poste ajouté." };
}

export async function saveBudgetPost(
  weddingId: string,
  input: { id: string; label: string; plannedEuros: string; actualEuros: string },
): Promise<ActionState> {
  const supabase = await coupleClient(weddingId);
  if (!supabase) return { error: "Réservé aux mariés." };
  const label = input.label.trim().slice(0, 80);
  const planned = centsFrom(input.plannedEuros);
  const actual = centsFrom(input.actualEuros);
  if (label.length < 1 || planned === null || actual === null) return { error: "Montant invalide." };
  const { error } = await supabase
    .from("budget_posts")
    .update({ label, planned_cents: planned, actual_cents: actual })
    .eq("id", input.id)
    .eq("wedding_id", weddingId);
  if (error) {
    if (error.code === "23505") return { error: "Ce nom est déjà utilisé." };
    return { error: relationMissing(error) ? PENDING : messageFromError(error) };
  }
  path(weddingId);
  return { success: "Enregistré." };
}

export async function removeBudgetPost(weddingId: string, id: string): Promise<ActionState> {
  const supabase = await coupleClient(weddingId);
  if (!supabase) return { error: "Réservé aux mariés." };
  const { error } = await supabase.from("budget_posts").delete().eq("id", id).eq("wedding_id", weddingId);
  if (error) return { error: relationMissing(error) ? PENDING : messageFromError(error) };
  path(weddingId);
  return { success: "Retiré." };
}

export async function addBudgetDeposit(
  weddingId: string,
  input: { postId: string; euros: string; dueOn: string; paid: boolean },
): Promise<ActionState> {
  const supabase = await coupleClient(weddingId);
  if (!supabase) return { error: "Réservé aux mariés." };
  const amount = centsFrom(input.euros);
  if (amount === null || amount <= 0) return { error: "Indiquez le montant de l'acompte." };
  const dueOn = parseIsoDate(input.dueOn);
  if (input.dueOn.trim() && !dueOn) return { error: "Date d'échéance invalide." };
  const { data: post, error: postError } = await supabase
    .from("budget_posts")
    .select("id")
    .eq("id", input.postId)
    .eq("wedding_id", weddingId)
    .maybeSingle();
  if (postError) return { error: messageFromError(postError) };
  if (!post) return { error: "Poste introuvable." };
  const { error } = await supabase.from("budget_deposits").insert({
    post_id: post.id,
    wedding_id: weddingId,
    amount_cents: amount,
    due_on: dueOn,
    paid_on: input.paid ? todayIso() : null,
  });
  if (error) return { error: relationMissing(error) ? PENDING : messageFromError(error) };
  path(weddingId);
  return { success: "Acompte ajouté." };
}

export async function setDepositPaid(weddingId: string, id: string, paid: boolean): Promise<ActionState> {
  const supabase = await coupleClient(weddingId);
  if (!supabase) return { error: "Réservé aux mariés." };
  const { error } = await supabase
    .from("budget_deposits")
    .update({ paid_on: paid ? todayIso() : null })
    .eq("id", id)
    .eq("wedding_id", weddingId);
  if (error) return { error: relationMissing(error) ? PENDING : messageFromError(error) };
  path(weddingId);
  return { success: paid ? "Acompte versé." : "Acompte rouvert." };
}

export async function removeBudgetDeposit(weddingId: string, id: string): Promise<ActionState> {
  const supabase = await coupleClient(weddingId);
  if (!supabase) return { error: "Réservé aux mariés." };
  const { error } = await supabase.from("budget_deposits").delete().eq("id", id).eq("wedding_id", weddingId);
  if (error) return { error: relationMissing(error) ? PENDING : messageFromError(error) };
  path(weddingId);
  return { success: "Acompte retiré." };
}
