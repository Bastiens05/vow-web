import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { requireSession } from "@/server/session";

export async function GET() {
  const session = await requireSession();
  const supabase = await createClient();
  const [{ data: messages }, { data: weddings }] = await Promise.all([
    supabase.from("messages").select("id, wedding_id, body, created_at, author_id").eq("author_id", session.userId),
    supabase.from("wedding_members").select("wedding_id, member_role").eq("user_id", session.userId),
  ]);
  await supabase.from("privacy_requests" as never).insert({ user_id: session.userId, kind: "export" } as never);
  return NextResponse.json({
    exportedAt: new Date().toISOString(),
    profile: { name: session.profile.full_name, email: session.email ?? session.profile.email, role: session.profile.role },
    weddings: weddings ?? [],
    messages: messages ?? [],
  });
}
