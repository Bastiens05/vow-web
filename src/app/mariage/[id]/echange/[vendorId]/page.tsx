import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CoupleThread } from "@/components/wedding/couple-thread";
import { isVendorCategory, vendorTradeLabel } from "@/lib/domain/categories";
import { publicObjectUrl } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";
import { getWeddingSpace, listDocuments, listMessages } from "@/server/data";

export const metadata: Metadata = { title: "Conversation" };

export default async function ExchangePage({ params }: { params: Promise<{ id: string; vendorId: string }> }) {
  const { id, vendorId } = await params;
  const space = await getWeddingSpace(id);
  const couple = space.role === "couple" || space.actingAsCouple;
  if (!couple) notFound();
  const supabase = await createClient();
  const { data: directory } = await supabase.rpc("wedding_directory", { p_wedding_id: id });
  const person = (directory ?? []).find((row) => row.user_id === vendorId && row.member_role === "vendor");
  if (!person) notFound();
  const { data: profile } = await supabase
    .from("vendor_profiles")
    .select("id, logo_path, business_name, category")
    .eq("user_id", vendorId)
    .maybeSingle();
  const messages = await listMessages(id, space.session.userId, vendorId);
  const quotes = profile
    ? await supabase.from("quotes").select("id, title, amount_cents, status").eq("wedding_id", id).eq("vendor_id", profile.id)
    : { data: [] as { id: string; title: string; amount_cents: number; status: string }[] };
  const documents = await listDocuments(id);
  const shared = await (supabase.from("document_shares" as never) as unknown as {
    select: (columns: string) => {
      eq: (column: string, value: string) => Promise<{ data: { document_id: string }[] | null }>;
    };
  })
    .select("document_id")
    .eq("vendor_user_id", vendorId);
  const sharedIds = new Set((shared.data ?? []).map((row) => row.document_id));
  const related = documents.filter((row) => row.uploaded_by === vendorId || sharedIds.has(row.id));
  const category = person.category && isVendorCategory(person.category) ? person.category : profile?.category;
  const trade = vendorTradeLabel(category);
  const name = person.business_name || profile?.business_name || person.full_name || trade;
  const logoUrl = profile?.logo_path ? publicObjectUrl("vendor-media", profile.logo_path) : null;

  return (
    <CoupleThread
      weddingId={id}
      vendorUserId={vendorId}
      trade={trade}
      name={name}
      initials={mark(name)}
      logoUrl={logoUrl}
      confirmed
      phone={person.phone?.replace(/\s/g, "") ?? ""}
      email={person.email ?? ""}
      messages={messages}
      photos={related
        .filter((row) => row.mime_type.startsWith("image/"))
        .map((row) => ({ url: `/api/documents/${row.id}`, at: row.created_at }))}
      quotes={(quotes.data ?? []).map((quote) => ({
        id: quote.id,
        title: quote.title,
        amount: `${(quote.amount_cents / 100).toLocaleString("fr-FR")} €`,
        status: quoteLabel(quote.status),
      }))}
      files={related.map((row) => ({ id: row.id, name: row.file_name, href: `/api/documents/${row.id}` }))}
    />
  );
}

function quoteLabel(status: string) {
  if (status === "sent") return "Envoyé";
  if (status === "accepted" || status === "validated") return "Accepté";
  if (status === "invoiced") return "Facturé";
  if (status === "draft") return "Brouillon";
  if (status === "refused" || status === "rejected") return "Refusé";
  return "Devis";
}

function mark(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("") || "P";
}
