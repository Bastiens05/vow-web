import { aiMonthlyBudgetCents, aiPriceModel, estimateAiCostCents } from "@/lib/domain/ai-budget";
import { createClient } from "@/lib/supabase/server";
import { serviceClient } from "@/server/service";

const memory = new Map<string, number>();

function monthKey(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit" }).format(new Date()).slice(0, 7);
}

export async function reserveAiBudget(inputTokens = 800, outputTokens = 500, model = "google/gemini-2.5-flash-lite"): Promise<"ok" | "limited"> {
  const cents = estimateAiCostCents(inputTokens, outputTokens, aiPriceModel(model));
  const limit = aiMonthlyBudgetCents();
  const supabase = await createClient();
  const rpc = await supabase.rpc("consume_ai_budget" as never, { p_cents: cents, p_limit_cents: limit } as never);
  if (!rpc.error && typeof (rpc as { data?: unknown }).data === "number") {
    return (rpc as { data: number }).data < 0 ? "limited" : "ok";
  }
  const admin = serviceClient();
  if (admin) {
    const key = monthKey();
    const current = await admin.from("ai_monthly_budget" as never).select("spent_cents").eq("month_key", key).maybeSingle();
    const spent = Number((current.data as { spent_cents?: number } | null)?.spent_cents ?? 0);
    if (spent >= limit) return "limited";
    await admin.from("ai_monthly_budget" as never).upsert({ month_key: key, spent_cents: spent + cents } as never);
    return "ok";
  }
  const key = monthKey();
  const spent = memory.get(key) ?? 0;
  if (spent >= limit) return "limited";
  memory.set(key, spent + cents);
  return "ok";
}
