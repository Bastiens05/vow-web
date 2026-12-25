import { NextResponse } from "next/server";
import { COPILOT_PRO_NOTE, isCopilotAction, takeCopilotTurn } from "@/lib/domain/copilot";
import { buildCopilotPreview } from "@/server/copilot";
import { getWeddingSpace } from "@/server/data";
import { getSession } from "@/server/session";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Connexion requise." }, { status: 401 });
  if (session.profile.role !== "vendor" || !session.vendor) {
    return NextResponse.json({ error: "Le copilote est réservé aux prestataires." }, { status: 403 });
  }
  if (session.featurePlan === "essentiel" && !session.isAdmin) {
    return NextResponse.json({ locked: true, note: COPILOT_PRO_NOTE }, { status: 200 });
  }
  let body: { weddingId?: string; action?: string };
  try {
    body = (await request.json()) as { weddingId?: string; action?: string };
  } catch {
    return NextResponse.json({ error: "Demande illisible." }, { status: 400 });
  }
  const weddingId = typeof body.weddingId === "string" ? body.weddingId : "";
  const action = typeof body.action === "string" ? body.action : "";
  if (!weddingId || !isCopilotAction(action)) return NextResponse.json({ error: "Ouvrez un mariage pour utiliser le copilote." }, { status: 400 });
  if (!takeCopilotTurn(session.userId)) return NextResponse.json({ error: "Le copilote a atteint sa limite pour cette heure." }, { status: 429 });
  try {
    const space = await getWeddingSpace(weddingId);
    if (space.role === "couple" || space.actingAsCouple) {
      return NextResponse.json({ error: "Le copilote est réservé aux prestataires." }, { status: 403 });
    }
    const preview = await buildCopilotPreview(weddingId, action);
    return NextResponse.json(preview);
  } catch {
    return NextResponse.json({ error: "Copilote indisponible pour le moment." }, { status: 503 });
  }
}
