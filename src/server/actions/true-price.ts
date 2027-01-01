"use server";

import { revalidatePath } from "next/cache";
import {
  eurosToCents,
  percentToBps,
  type TruePriceInputs,
} from "@/lib/domain/true-price";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/server/actions/auth";
import { requireSession } from "@/server/session";

function missing(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return error.code === "PGRST202" || error.code === "PGRST205" || error.code === "42P01" || /schema cache|does not exist|Could not find/i.test(error.message ?? "");
}

export async function saveTruePriceInputs(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireSession();
  if (!session.vendor) return { error: "Réservé aux prestataires." };
  const weddings = Math.max(0, Math.floor(Number(String(formData.get("weddings") ?? "0").replace(",", ".")) || 0));
  const row = {
    vendor_id: session.vendor.id,
    desired_annual_net_cents: eurosToCents(String(formData.get("net") ?? "")),
    social_charges_bps: percentToBps(String(formData.get("charges") ?? "21,4")),
    annual_fixed_costs_cents: eurosToCents(String(formData.get("fixed") ?? "")),
    weddings_per_year: Math.min(400, weddings),
    variable_album_cents: eurosToCents(String(formData.get("album") ?? "")),
    variable_assistant_cents: eurosToCents(String(formData.get("assistant") ?? "")),
    variable_lab_cents: eurosToCents(String(formData.get("lab") ?? "")),
    variable_packaging_cents: eurosToCents(String(formData.get("packaging") ?? "")),
    variable_shipping_cents: eurosToCents(String(formData.get("shipping") ?? "")),
    variable_travel_cents: eurosToCents(String(formData.get("travel") ?? "")),
  };
  const supabase = await createClient();
  const { error } = await supabase.from("vendor_price_inputs").upsert(row);
  if (error) {
    if (missing(error)) return { error: "L'enregistrement sera possible après la mise à jour de la base." };
    return { error: "Les chiffres n'ont pas pu être enregistrés." };
  }
  revalidatePath("/reglages");
  return { success: "Chiffres enregistrés." };
}

export async function loadTruePriceInputs(vendorId: string): Promise<TruePriceInputs | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("vendor_price_inputs").select("*").eq("vendor_id", vendorId).maybeSingle();
  if (error || !data) return null;
  return {
    desiredAnnualNetCents: data.desired_annual_net_cents,
    socialChargesBps: data.social_charges_bps,
    annualFixedCostsCents: data.annual_fixed_costs_cents,
    weddingsPerYear: data.weddings_per_year,
    variableAlbumCents: data.variable_album_cents,
    variableAssistantCents: data.variable_assistant_cents,
    variableLabCents: data.variable_lab_cents,
    variablePackagingCents: data.variable_packaging_cents,
    variableShippingCents: data.variable_shipping_cents,
    variableTravelCents: data.variable_travel_cents,
  };
}
