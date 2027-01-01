import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { requireSession } from "@/server/session";

export async function POST() {
  const session = await requireSession();
  const supabase = await createClient();
  await supabase.from("privacy_requests" as never).insert({ user_id: session.userId, kind: "delete" } as never);
  return NextResponse.redirect(new URL("/reglages?suppression=enregistree", process.env.NEXT_PUBLIC_SITE_URL || "http://127.0.0.1:3000"));
}
