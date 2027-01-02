import { isVendorCategory, type VendorCategory } from "@/lib/domain/categories";
import { genericTrade } from "./generic";
import { photographerTrade } from "./photographer";
import type { TradeConfig } from "./types";

export type { TradeConfig, TradeLink, TradeQuestion, TradeTab } from "./types";
export { photographerTrade } from "./photographer";
export { genericTrade } from "./generic";

export function resolveTradeCategory(value: string | null | undefined): VendorCategory | null {
  return value && isVendorCategory(value) ? value : null;
}

/** Source unique : vendor_profiles.category. Le photographe garde exactement les textes actuels. */
export function getTrade(category: string | null | undefined): TradeConfig {
  const resolved = resolveTradeCategory(category);
  if (resolved === "photographer") return photographerTrade;
  return genericTrade(resolved);
}

export function tradeFromVendor(vendor: { category?: string | null } | null | undefined): TradeConfig {
  return getTrade(vendor?.category ?? null);
}
