import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { requireSession } from "@/server/session";

export async function GET() {
  const session = await requireSession();
  const supabase = await createClient();
  const { data: memberships } = await supabase.from("wedding_members").select("wedding_id, member_role").eq("user_id", session.userId);
  const weddingIds = (memberships ?? []).map((row) => row.wedding_id);
  const vendorId = session.vendor?.id;
  const [
    { data: weddings },
    { data: quotes },
    { data: invoices },
    { data: documents },
    { data: messages },
  ] = await Promise.all([
    weddingIds.length ? supabase.from("weddings").select("*").in("id", weddingIds) : Promise.resolve({ data: [] }),
    vendorId
      ? supabase.from("quotes").select("*").eq("vendor_id", vendorId)
      : weddingIds.length
        ? supabase.from("quotes").select("*").in("wedding_id", weddingIds)
        : Promise.resolve({ data: [] }),
    vendorId
      ? supabase.from("invoices").select("*").eq("vendor_id", vendorId)
      : weddingIds.length
        ? supabase.from("invoices").select("*").in("wedding_id", weddingIds)
        : Promise.resolve({ data: [] }),
    weddingIds.length ? supabase.from("documents").select("id, wedding_id, title, created_at").in("wedding_id", weddingIds) : Promise.resolve({ data: [] }),
    weddingIds.length
      ? supabase.from("messages").select("id, wedding_id, body, created_at, author_id").in("wedding_id", weddingIds)
      : Promise.resolve({ data: [] }),
  ]);
  await supabase.from("privacy_requests" as never).insert({ user_id: session.userId, kind: "export" } as never);
  const payload = {
    exportedAt: new Date().toISOString(),
    profile: { name: session.profile.full_name, email: session.email ?? session.profile.email, role: session.profile.role },
    weddings: weddings ?? [],
    quotes: quotes ?? [],
    invoices: invoices ?? [],
    documents: documents ?? [],
    messages: messages ?? [],
  };
  return new NextResponse(JSON.stringify(payload, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="ringlink-export.json"',
    },
  });
}
