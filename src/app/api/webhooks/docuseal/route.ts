import { NextResponse } from "next/server";
import { docusealConfigured } from "@/lib/domain/contract-sign";
import { serviceClient } from "@/server/service";

export async function POST(request: Request) {
  if (!docusealConfigured()) return NextResponse.json({ error: "DocuSeal fermé" }, { status: 503 });
  const secret = process.env.DOCUSEAL_WEBHOOK_SECRET?.trim();
  if (secret && request.headers.get("x-docuseal-secret") !== secret) {
    return NextResponse.json({ error: "Signature webhook invalide" }, { status: 401 });
  }
  const payload = (await request.json().catch(() => null)) as { event_type?: string; data?: { submission_id?: number | string; external_id?: string } } | null;
  if (!payload?.data?.submission_id) return NextResponse.json({ ok: true });
  const admin = serviceClient();
  if (!admin) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
  const { data: contract } = await admin
    .from("wedding_contracts")
    .select("id, status")
    .eq("docuseal_submission_id", String(payload.data.submission_id))
    .maybeSingle();
  if (!contract) return NextResponse.json({ ok: true });
  if (payload.event_type === "form.completed" && payload.data.external_id) {
    await admin
      .from("contract_signers")
      .update({ status: "signed", signed_at: new Date().toISOString() })
      .eq("contract_id", contract.id)
      .eq("user_id", payload.data.external_id);
  }
  return NextResponse.json({ ok: true });
}
