import { NextResponse } from "next/server";
import { WITHDRAWAL_FORM } from "@/lib/domain/legal-docs";
import { requireSession } from "@/server/session";

export async function GET() {
  await requireSession();
  return new NextResponse(WITHDRAWAL_FORM, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Content-Disposition": 'attachment; filename="formulaire-retractation.txt"',
    },
  });
}
