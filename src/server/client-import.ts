import { generateInvitationToken } from "@/lib/domain/token";
import {
  importReportSummary,
  previewImport,
  type ColumnMapping,
  type ExistingWeddingRef,
  type ImportPreviewRow,
  parseCsv,
  mapImportRows,
} from "@/lib/domain/client-import";
import { PLAN_LIMITS } from "@/lib/domain/plans";
import { createClient } from "@/lib/supabase/server";
import { requireSession } from "@/server/session";

export async function existingWeddingRefs(vendorUserId: string): Promise<ExistingWeddingRef[]> {
  const supabase = await createClient();
  const { data: memberships } = await supabase.from("wedding_members").select("wedding_id").eq("user_id", vendorUserId).eq("member_role", "vendor");
  const ids = (memberships ?? []).map((row) => row.wedding_id);
  if (ids.length === 0) return [];
  const [{ data: weddings }, { data: invitations }, { data: members }] = await Promise.all([
    supabase.from("weddings").select("id, wedding_date").in("id", ids),
    supabase.from("invitations").select("wedding_id, email").in("wedding_id", ids).eq("invited_role", "couple"),
    supabase.from("wedding_members").select("wedding_id, user_id").in("wedding_id", ids).eq("member_role", "couple"),
  ]);
  const coupleIds = [...new Set((members ?? []).map((row) => row.user_id))];
  const { data: profiles } = coupleIds.length
    ? await supabase.from("profiles").select("id, email").in("id", coupleIds)
    : { data: [] };
  const emailByUser = new Map((profiles ?? []).map((row) => [row.id, row.email]));
  const refs: ExistingWeddingRef[] = [];
  for (const wedding of weddings ?? []) {
    const invite = (invitations ?? []).find((row) => row.wedding_id === wedding.id);
    const member = (members ?? []).find((row) => row.wedding_id === wedding.id);
    const email = invite?.email || (member ? emailByUser.get(member.user_id) ?? "" : "");
    refs.push({ id: wedding.id, email, weddingDate: wedding.wedding_date });
  }
  return refs;
}

export async function previewClientImport(csv: string, mapping: ColumnMapping) {
  const session = await requireSession();
  if (session.profile.role !== "vendor" || !session.vendor) {
    return { error: "Réservé aux prestataires." };
  }
  const parsed = parseCsv(csv);
  const rows = previewImport(mapImportRows(parsed, mapping), await existingWeddingRefs(session.userId));
  return { headers: parsed.headers, rows, summary: importReportSummary(rows) };
}

export async function commitClientImport(csv: string, mapping: ColumnMapping) {
  const session = await requireSession();
  if (session.profile.role !== "vendor" || !session.vendor) {
    return { error: "Réservé aux prestataires." };
  }
  const preview = await previewClientImport(csv, mapping);
  if ("error" in preview) return preview;
  const supabase = await createClient();
  const plan = session.billing?.plan;
  const paid = plan === "essentiel" || plan === "pro" || plan === "studio";
  const { count } = await supabase.from("weddings").select("id", { count: "exact", head: true }).eq("created_by", session.userId);
  let remaining = paid || session.billing?.status === "trialing" ? Number.POSITIVE_INFINITY : Math.max(0, PLAN_LIMITS.gratuit.weddingsTotal - (count ?? 0));

  const { data: lastQuote } = await supabase.from("quotes").select("number").eq("vendor_id", session.vendor.id).order("number", { ascending: false }).limit(1);
  let nextQuote = (lastQuote?.[0]?.number ?? 0) + 1;

  const { data: batch, error: batchError } = await supabase
    .from("vendor_client_imports" as never)
    .insert({
      vendor_id: session.vendor.id,
      created_by: session.userId,
      mapping,
      report: preview.summary,
    } as never)
    .select("id")
    .maybeSingle();
  if (batchError || !batch) return { error: "L'import n'a pas pu être enregistré. La migration n'est peut-être pas encore appliquée." };
  const importId = (batch as { id: string }).id;

  const createdIds = new Map<number, string>();
  const stored: ImportPreviewRow[] = [];
  let quotesCreated = 0;
  let quotesSkipped = 0;

  for (const row of preview.rows) {
    if (row.action === "skip") {
      stored.push(row);
      await insertImportRow(importId, session.vendor.id, row, null, null, null, false);
      continue;
    }
    let weddingId = row.weddingId && !row.weddingId.startsWith("pending:") ? row.weddingId : null;
    if (!weddingId && row.weddingId?.startsWith("pending:")) {
      const line = Number(row.weddingId.slice("pending:".length));
      weddingId = createdIds.get(line) ?? null;
    }
    let createdWedding = false;
    if (!weddingId) {
      if (remaining <= 0) {
        const skipped = { ...row, action: "skip" as const, error: "Plafond de mariages atteint.", weddingId: null };
        stored.push(skipped);
        await insertImportRow(importId, session.vendor.id, skipped, null, null, null, false);
        continue;
      }
      const { data, error } = await supabase.rpc("create_wedding", {
        p_partner_one: row.partnerOne,
        p_partner_two: row.partnerTwo,
        p_wedding_date: row.weddingDate,
        p_venue_name: row.venueName,
        p_venue_city: row.venueCity,
        p_partner_one_last: row.partnerOneLast || undefined,
        p_partner_two_last: row.partnerTwoLast || undefined,
      });
      if (error || !data) {
        const skipped = { ...row, action: "skip" as const, error: "Le mariage n'a pas pu être créé.", weddingId: null };
        stored.push(skipped);
        await insertImportRow(importId, session.vendor.id, skipped, null, null, null, false);
        continue;
      }
      weddingId = data;
      createdWedding = true;
      remaining -= 1;
      createdIds.set(row.line, weddingId);
    }

    let invitationId: string | null = null;
    if (row.email && row.email !== session.profile.email.toLowerCase()) {
      const token = generateInvitationToken();
      const invited = await supabase.rpc("create_invitation", {
        p_wedding_id: weddingId,
        p_email: row.email,
        p_role: "couple",
        p_token: token,
        p_invitee_name: `${row.partnerOne} ${row.partnerTwo}`.trim(),
      });
      const payload = invited.data && typeof invited.data === "object" && !Array.isArray(invited.data) ? (invited.data as { id?: string }) : null;
      invitationId = payload?.id ?? null;
    }

    let quoteId: string | null = null;
    if (row.quoteAmountCents !== null) {
      const title = row.quoteTitle.slice(0, 160);
      const { data: existingQuotes } = await supabase
        .from("quotes")
        .select("id, title, amount_cents")
        .eq("wedding_id", weddingId)
        .eq("vendor_id", session.vendor.id)
        .eq("amount_cents", row.quoteAmountCents);
      const duplicate = (existingQuotes ?? []).find((quote) => quote.title.trim().toLowerCase() === title.trim().toLowerCase());
      if (duplicate) {
        quoteId = duplicate.id;
        quotesSkipped += 1;
      } else {
        const { data: quote } = await supabase
          .from("quotes")
          .insert({
            wedding_id: weddingId,
            vendor_id: session.vendor.id,
            number: nextQuote,
            title,
            amount_cents: row.quoteAmountCents,
            status: row.quoteStatus ?? "draft",
          })
          .select("id")
          .maybeSingle();
        quoteId = quote?.id ?? null;
        if (quoteId) {
          nextQuote += 1;
          quotesCreated += 1;
        }
      }
    }

    const saved = { ...row, weddingId, action: createdWedding ? ("create" as const) : ("attach" as const) };
    stored.push(saved);
    await insertImportRow(importId, session.vendor.id, saved, weddingId, quoteId, invitationId, createdWedding);
  }

  const summary = importReportSummary(stored, { created: quotesCreated, skipped: quotesSkipped });
  await supabase.from("vendor_client_imports" as never).update({ report: summary } as never).eq("id", importId);
  return { importId, rows: stored, summary, emailsSent: 0, importedAt: new Date().toISOString(), status: "completed" };
}

export async function undoLastClientImport() {
  const session = await requireSession();
  if (session.profile.role !== "vendor") return { error: "Réservé aux prestataires." };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("undo_last_client_import" as never);
  if (error) return { error: "L'annulation n'a pas abouti." };
  return data as { ok: boolean; error?: string; removedWeddings?: number; removedQuotes?: number };
}

export async function lastClientImport() {
  const session = await requireSession();
  if (!session.vendor) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("vendor_client_imports" as never)
    .select("id, status, report, created_at, undone_at")
    .eq("vendor_id", session.vendor.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return data as { id: string; status: string; report: Record<string, number>; created_at: string; undone_at: string | null } | null;
}

async function insertImportRow(
  importId: string,
  vendorId: string,
  row: ImportPreviewRow,
  weddingId: string | null,
  quoteId: string | null,
  invitationId: string | null,
  createdWedding: boolean,
) {
  const supabase = await createClient();
  await supabase.from("vendor_client_import_rows" as never).insert({
    import_id: importId,
    vendor_id: vendorId,
    wedding_id: weddingId,
    quote_id: quoteId,
    invitation_id: invitationId,
    created_wedding: createdWedding,
    action: row.action,
    email: row.email,
    wedding_date: row.weddingDate,
    detail: row.error ?? "",
  } as never);
}
