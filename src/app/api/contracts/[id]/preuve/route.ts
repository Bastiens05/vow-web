import { NextResponse } from "next/server";
import { certificatePdf } from "@/lib/domain/certificate-pdf";
import { createClient } from "@/lib/supabase/server";
import { requireSession } from "@/server/session";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  await requireSession();
  const { id } = await context.params;
  const supabase = await createClient();
  const { data: proof } = await supabase.from("signature_proofs").select("*").eq("contract_id", id).maybeSingle();
  if (!proof) return new NextResponse("Pas encore signé", { status: 404 });
  const events = Array.isArray(proof.events) ? proof.events : [];
  const first = (events[0] ?? {}) as { name?: string; at?: string; ip?: string; userAgent?: string };
  const pdf = await certificatePdf({
    documentName: "contrat-signe.pdf",
    sha256: proof.pdf_sha256,
    signerName: events.map((event) => String((event as { name?: string }).name ?? "")).filter(Boolean).join(", ") || first.name || "",
    signedAt: String(first.at ?? proof.created_at),
    ip: String(first.ip ?? ""),
    userAgent: String(first.userAgent ?? ""),
  });
  return new NextResponse(Buffer.from(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'attachment; filename="dossier-preuve-signature.pdf"',
    },
  });
}
