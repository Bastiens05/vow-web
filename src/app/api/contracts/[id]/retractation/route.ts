import { NextResponse } from "next/server";
import { fillWithdrawalPlaceholders, withdrawalFormFor } from "@/lib/domain/quote-legal";
import { publicPostalAddress } from "@/server/legal-address";
import { createClient } from "@/lib/supabase/server";
import { serviceClient } from "@/server/service";
import { requireSession } from "@/server/session";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  await requireSession();
  const { id } = await context.params;
  const supabase = await createClient();
  const { data: contract } = await supabase.from("wedding_contracts").select("vendor_id").eq("id", id).maybeSingle();
  if (!contract) return new NextResponse("Introuvable", { status: 404 });
  const reader = serviceClient() ?? supabase;
  const [{ data: vendor }, { data: identity }] = await Promise.all([
    reader.from("vendor_profiles").select("business_name, city, contact_email").eq("id", contract.vendor_id).maybeSingle(),
    reader.from("vendor_billing_identity").select("legal_address").eq("vendor_id", contract.vendor_id).maybeSingle(),
  ]);
  const form = fillWithdrawalPlaceholders(
    withdrawalFormFor({
      name: vendor?.business_name,
      address: publicPostalAddress(identity?.legal_address || vendor?.city || ""),
      email: vendor?.contact_email,
    }),
    {
      name: vendor?.business_name,
      address: publicPostalAddress(identity?.legal_address || vendor?.city || ""),
      email: vendor?.contact_email,
    },
  );
  return new NextResponse(form, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Content-Disposition": 'attachment; filename="formulaire-retractation.txt"',
    },
  });
}
