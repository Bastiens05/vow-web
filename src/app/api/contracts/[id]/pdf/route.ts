import { NextResponse } from "next/server";
import { contractVisibleToCouple } from "@/lib/domain/contract-sign";
import { createClient } from "@/lib/supabase/server";
import { contractPdfBytes } from "@/server/quote-cycle";
import { requireSession } from "@/server/session";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  await requireSession();
  const { id } = await context.params;
  const supabase = await createClient();
  const { data: contract } = await supabase.from("wedding_contracts").select("id, status, wedding_id").eq("id", id).maybeSingle();
  if (!contract) return new NextResponse("Introuvable", { status: 404 });
  const { data: couple } = await supabase.rpc("is_wedding_couple", { wid: contract.wedding_id });
  if (couple && !contractVisibleToCouple(contract.status)) return new NextResponse("Introuvable", { status: 404 });
  const pdf = await contractPdfBytes(id);
  if (!pdf) return new NextResponse("Introuvable", { status: 404 });
  return new NextResponse(Buffer.from(pdf.bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${pdf.fileName}"`,
    },
  });
}
