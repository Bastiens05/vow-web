import { NextResponse } from "next/server";
import type { ColumnMapping } from "@/lib/domain/client-import";
import { commitClientImport, previewClientImport } from "@/server/client-import";
import { requireSession } from "@/server/session";

export async function POST(request: Request) {
  const { denyVendorWriteResponse } = await import("@/server/vendor-write");
  const denied = await denyVendorWriteResponse();
  if (denied) return denied;

  const session = await requireSession();
  if (session.profile.role !== "vendor") return NextResponse.json({ error: "Réservé aux prestataires." }, { status: 403 });

  const contentType = request.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    const body = (await request.json()) as { csv?: string; mapping?: ColumnMapping; commit?: boolean };
    const csv = String(body.csv ?? "");
    const mapping = body.mapping ?? {};
    if (!csv.trim()) return NextResponse.json({ error: "Ajoutez un fichier CSV." }, { status: 400 });
    const result = body.commit ? await commitClientImport(csv, mapping) : await previewClientImport(csv, mapping);
    if ("error" in result) return NextResponse.json(result, { status: 400 });
    return NextResponse.json(result);
  }

  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Ajoutez un fichier CSV." }, { status: 400 });
  const { decodeCsvBytes, parseCsv, guessColumnMapping } = await import("@/lib/domain/client-import");
  const text = decodeCsvBytes(await file.arrayBuffer());
  const parsed = parseCsv(text);
  return NextResponse.json({ headers: parsed.headers, mapping: guessColumnMapping(parsed.headers), preview: parsed.rows.slice(0, 6) });
}
