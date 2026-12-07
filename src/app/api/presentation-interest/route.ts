import { CONTACT_EMAIL } from "@/lib/contact";
import { createClient } from "@/lib/supabase/server";

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const CLOSED = `L'inscription n'est pas encore ouverte. Écrivez-nous à ${CONTACT_EMAIL}.`;

export async function POST(request: Request) {
  let body: { kind?: unknown; trade?: unknown; email?: unknown; consent?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "La demande est incomplète." }, { status: 400 });
  }
  const kind = body.kind === "vendor" || body.kind === "couple" ? body.kind : null;
  const email = String(body.email ?? "").trim().toLowerCase();
  const trade = kind === "vendor" ? String(body.trade ?? "").trim().slice(0, 80) : "";
  if (!kind || !EMAIL.test(email) || body.consent !== true) {
    return Response.json({ error: "Indiquez qui vous êtes, un e-mail, et acceptez la conservation de la demande." }, { status: 400 });
  }
  if (kind === "vendor" && trade.length < 2) {
    return Response.json({ error: "Indiquez votre métier." }, { status: 400 });
  }

  const supabase = await createClient();
  const writer = supabase as unknown as {
    from: (name: string) => {
      insert: (row: { kind: string; trade: string; email: string; consent: boolean }) => Promise<{ error: { message: string } | null }>;
    };
  };
  const { error } = await writer.from("presentation_interest").insert({ kind, trade, email, consent: true });
  if (error && /schema cache|does not exist|could not find the table|presentation_interest/i.test(error.message)) {
    return Response.json({ pending: true, message: CLOSED }, { status: 503 });
  }
  if (error) return Response.json({ error: "La demande n'a pas pu être enregistrée." }, { status: 400 });
  return Response.json({ ok: true, message: "C'est noté." });
}
