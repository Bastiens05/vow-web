import { vendorAccess } from "@/lib/domain/billing";
import { daysUntil } from "@/lib/domain/next-actions";
import { documentNumber, formatEuros } from "@/lib/domain/money";
import { coupleFullNames, formatLongDate, todayIso, weddingTitle } from "@/lib/domain/format";
import { publicObjectUrl } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";
import { listMyWeddings } from "@/server/data";
import type { SessionProfile } from "@/server/session";
import { partitionWeddings } from "@/lib/domain/access";
import { weddingPaymentSummary } from "@/lib/domain/wedding-payments";
import { getTrade } from "@/trades";

export function trialBanner(session: SessionProfile): string | null {
  if (session.profile.role !== "vendor") return null;
  const access = vendorAccess({
    role: "vendor",
    isAdmin: session.isAdmin,
    status: session.billing?.status ?? null,
    trialEndsAt: session.billing?.trial_ends_at ?? null,
    testerUntil: session.billing?.tester_until ?? null,
  });
  if (access.reason !== "trial" || access.daysLeft === null) return null;
  if (access.daysLeft <= 0) return "Essai Pro · se termine aujourd'hui";
  return `Essai Pro · ${access.daysLeft} jour${access.daysLeft > 1 ? "s" : ""} restant${access.daysLeft > 1 ? "s" : ""}`;
}

export async function countUnreadAlerts(userId: string): Promise<number> {
  const supabase = await createClient();
  const { data: notes } = await supabase
    .from("wedding_notifications")
    .select("id, author_id, recipient_user_id, kind")
    .order("created_at", { ascending: false })
    .limit(40);
  const others = (notes ?? []).filter(
    (note) =>
      note.author_id !== userId &&
      (note.recipient_user_id === userId || (note.recipient_user_id == null && note.kind !== "message")),
  );
  if (others.length === 0) return 0;
  const { data: reads } = await supabase
    .from("notification_reads")
    .select("notification_id")
    .in(
      "notification_id",
      others.map((note) => note.id),
    );
  const seen = new Set((reads ?? []).map((row) => row.notification_id));
  return others.filter((note) => !seen.has(note.id)).length;
}

export type VendorDeskHome = {
  trial: string | null;
  unread: number;
  roleLabel: string;
  firstName: string;
  photoSrc: string | null;
  photoAlt: string;
  customHero: boolean;
  brief: string[];
  deliveryDetail: string;
  comptaDetail: string;
  marketingDetail: string;
  settingsDetail: string;
};

export async function loadVendorDeskHome(session: SessionProfile, firstName: string, roleLabel: string): Promise<VendorDeskHome> {
  const supabase = await createClient();
  const today = todayIso();
  const weddings = await listMyWeddings(session.userId);
  const { upcoming } = partitionWeddings(
    weddings.map((wedding) => ({ ...wedding, weddingDate: wedding.wedding_date, isDemo: wedding.is_demo })),
    today,
  );
  const real = upcoming.filter((wedding) => !wedding.isDemo);
  const dated = real.filter((wedding) => Boolean(wedding.weddingDate) && wedding.weddingDate! >= today);
  const next = dated.sort((a, b) => (a.weddingDate ?? "").localeCompare(b.weddingDate ?? ""))[0] ?? real[0] ?? null;
  const ids = weddings.filter((wedding) => !wedding.is_demo).map((wedding) => wedding.id);
  const vendorId = session.vendor?.id ?? null;

  const [photos, invoices, payments, requests, deliveries, leads, quotes, deposits, unread] = await Promise.all([
    vendorId
      ? supabase
          .from("vendor_photos")
          .select("storage_path, caption")
          .eq("vendor_id", vendorId)
          .eq("caption", "ringlink-hero")
          .order("created_at", { ascending: false })
          .limit(1)
      : Promise.resolve({ data: [] }),
    vendorId && ids.length
      ? supabase.from("invoices").select("id, wedding_id, status, amount_cents, title, due_on").eq("vendor_id", vendorId).in("wedding_id", ids)
      : Promise.resolve({ data: [] }),
    vendorId
      ? supabase.from("invoice_payments").select("invoice_id, wedding_id, kind, amount_cents").eq("vendor_id", vendorId)
      : Promise.resolve({ data: [] }),
    vendorId && ids.length
      ? supabase.from("wedding_document_requests").select("wedding_id, status").eq("vendor_id", vendorId).in("wedding_id", ids)
      : Promise.resolve({ data: [] }),
    vendorId ? supabase.from("deliveries").select("wedding_id").eq("vendor_id", vendorId) : Promise.resolve({ data: [] }),
    vendorId ? supabase.from("leads").select("id, status").eq("vendor_id", vendorId) : Promise.resolve({ data: [] }),
    vendorId && ids.length
      ? supabase.from("quotes").select("wedding_id, status, amount_cents").eq("vendor_id", vendorId).in("wedding_id", ids)
      : Promise.resolve({ data: [] }),
    vendorId && ids.length
      ? supabase.from("deposits").select("wedding_id, amount_cents, status, due_on").eq("vendor_id", vendorId).in("wedding_id", ids)
      : Promise.resolve({ data: [] }),
    countUnreadAlerts(session.userId),
  ]);

  const photoPath = photos.data?.[0]?.storage_path;
  const photoUrl = photoPath ? publicObjectUrl("vendor-media", photoPath) : null;
  const nextId = next?.id ?? null;
  const nextInvoices = (invoices.data ?? []).filter((invoice) => invoice.wedding_id === nextId && invoice.amount_cents > 0 && !/avoir/i.test(invoice.title));
  const nextPayments = (payments.data ?? []).filter((payment) => payment.wedding_id === nextId);
  const money = weddingPaymentSummary({
    quotes: (quotes.data ?? []).filter((quote) => quote.wedding_id === nextId),
    payments: nextPayments,
    invoices: nextInvoices,
    deposits: (deposits.data ?? []).filter((deposit) => deposit.wedding_id === nextId),
  });
  const depositPaid = money.depositPaid ? money.depositAmountCents : 0;
  const remaining = money.remainingCents;
  const billed = money.totalCents;
  const pendingDocs = (requests.data ?? []).filter((row) => row.wedding_id === nextId && (row.status === "needed" || row.status === "correction")).length;
  const delivered = new Set((deliveries.data ?? []).map((row) => row.wedding_id));
  const openGalleries = real.filter((wedding) => !delivered.has(wedding.id)).length;
  const trade = getTrade(session.vendor?.category ?? null);
  const collected = (payments.data ?? []).reduce((sum, row) => sum + row.amount_cents, 0);
  const pendingContent = (leads.data ?? []).filter((lead) => lead.status === "nouvelle").length;
  const days = next?.weddingDate ? daysUntil(next.weddingDate, today) : null;

  const brief: string[] = [];
  if (next) {
    const when = days === null ? "date à fixer" : days === 0 ? "aujourd'hui" : days === 1 ? "dans 1 jour" : `dans ${days} jours`;
    const place = next.venue_name ? ` · ${next.venue_name}` : "";
    const couple =
      coupleFullNames(next.partner_one_name, next.partner_one_last_name, next.partner_two_name, next.partner_two_last_name) ||
      weddingTitle(next.partner_one_name, next.partner_two_name);
    brief.push(`${couple} · ${when}${place}.`);
    if (depositPaid > 0 || remaining > 0 || billed > 0) {
      const depositBit = depositPaid > 0 ? `Acompte ${formatEuros(depositPaid)} reçu.` : "Acompte en attente.";
      const restBit = remaining > 0 ? ` Reste ${formatEuros(remaining)}.` : billed > 0 ? " Solde réglé." : "";
      brief.push(`${depositBit}${restBit}`);
    }
    if (pendingDocs > 0) {
      brief.push(`${pendingDocs} document${pendingDocs > 1 ? "s" : ""} encore attendu${pendingDocs > 1 ? "s" : ""} du couple.`);
    } else {
      brief.push("Aucun document en attente du couple.");
    }
  } else {
    brief.push("Aucun mariage à venir pour le moment.");
  }

  return {
    trial: trialBanner(session),
    unread,
    roleLabel,
    firstName,
    photoSrc: photoUrl,
    customHero: Boolean(photoUrl),
    photoAlt: photoUrl ? "Photo d'accueil" : "Photo de mariage par défaut",
    brief,
    deliveryDetail:
      openGalleries <= 0
        ? trade.labels.deliveryEmpty
        : openGalleries === 1
          ? trade.labels.deliveryOne
          : `${openGalleries} ${trade.labels.deliveryMany}`,
    comptaDetail: collected > 0 ? `${formatEuros(collected)} encaissés` : "Aucun encaissement",
    marketingDetail: pendingContent > 0 ? `${pendingContent} contenu${pendingContent > 1 ? "s" : ""} à valider` : "Publications et avis",
    settingsDetail: session.billing?.status === "active" ? "Compte à jour" : trialBanner(session) ? "Essai en cours" : "Compte et préférences",
  };
}

export type WeddingOverview = {
  depositCents: number;
  remainingCents: number;
  paidCents: number;
  billedCents: number;
  totalCents: number;
  depositPaid: boolean;
  invoiceLabel: string | null;
  invoiceHref: string;
  balanceNote: string | null;
  steps: { label: string; done: boolean; href: string }[];
  docs: { label: string; status: string; href: string }[];
  photoChoices: { name: string; status: string }[];
  signed: boolean;
};

export async function loadWeddingOverview(input: {
  weddingId: string;
  vendorId: string | null;
  userId: string;
  partnerOne: string;
  partnerTwo: string;
  venueName: string;
  category?: string | null;
}): Promise<WeddingOverview> {
  const trade = getTrade(input.category ?? null);
  const supabase = await createClient();
  const vendorId = input.vendorId;
  const [quotes, invoices, deposits, payments, requests, choices, timeline, crew] = await Promise.all([
    supabase.from("quotes").select("id, status, amount_cents").eq("wedding_id", input.weddingId),
    vendorId
      ? supabase.from("invoices").select("id, number, title, amount_cents, status, due_on, created_at").eq("wedding_id", input.weddingId).eq("vendor_id", vendorId)
      : Promise.resolve({ data: [] }),
    vendorId
      ? supabase.from("deposits").select("amount_cents, status, due_on").eq("wedding_id", input.weddingId).eq("vendor_id", vendorId)
      : Promise.resolve({ data: [] }),
    vendorId
      ? supabase.from("invoice_payments").select("invoice_id, kind, amount_cents").eq("wedding_id", input.weddingId).eq("vendor_id", vendorId)
      : Promise.resolve({ data: [] }),
    vendorId
      ? supabase.from("wedding_document_requests").select("id, title, status").eq("wedding_id", input.weddingId).eq("vendor_id", vendorId).order("position")
      : Promise.resolve({ data: [] }),
    supabase
      .from("photo_publication_choices" as never)
      .select("author_id, none_publication, withdrawn_at, usage_site, usage_social, usage_ads")
      .eq("wedding_id", input.weddingId)
      .order("created_at", { ascending: false }),
    supabase.from("timeline_slots").select("id").eq("wedding_id", input.weddingId).limit(1),
    vendorId ? supabase.from("crew_members").select("name").eq("vendor_id", vendorId).eq("active", true).limit(1) : Promise.resolve({ data: [] }),
  ]);

  const signed = (quotes.data ?? []).some((quote) => quote.status === "accepted" || quote.status === "signed" || quote.status === "invoiced");
  const invoiceRows = (invoices.data ?? []).filter((invoice) => invoice.amount_cents > 0 && !/avoir/i.test(invoice.title));
  const paymentRows = payments.data ?? [];
  const money = weddingPaymentSummary({
    quotes: quotes.data ?? [],
    payments: paymentRows,
    invoices: invoiceRows,
    deposits: deposits.data ?? [],
  });
  const paidCents = money.paidCents;
  const billedCents = money.totalCents;
  const depositAmount = money.depositAmountCents;
  const remaining = money.remainingCents;
  const depositInvoice = invoiceRows.find((invoice) => /acompte/i.test(invoice.title)) ?? invoiceRows[0] ?? null;
  const year = depositInvoice ? new Date(depositInvoice.created_at).getFullYear() : new Date().getFullYear();
  const invoiceLabel = depositInvoice
    ? `Facture ${/acompte/i.test(depositInvoice.title) ? "d'acompte" : ""} n° ${documentNumber("F", year, depositInvoice.number)} · ${formatEuros(depositInvoice.amount_cents)}`.replace("  ", " ")
    : null;
  const due = money.balanceDueOn;
  const balanceNote =
    remaining > 0
      ? `Solde de ${formatEuros(remaining)} à régler${due ? ` avant le ${formatLongDate(due)}` : ""}.`
      : billedCents > 0
        ? "Le solde est réglé."
        : null;

  const hasTimeline = (timeline.data ?? []).length > 0;
  const crewName = crew.data?.[0]?.name;
  const steps = [
    { label: "Devis signé et acompte reçu", done: signed && money.depositPaid, href: `/mariage/${input.weddingId}/devis` },
    {
      label: input.venueName ? trade.labels.scoutStepVenue(input.venueName) : trade.labels.scoutStep,
      done: false,
      href: trade.wedding.showScout ? `/mariage/${input.weddingId}/reperage` : `/mariage/${input.weddingId}/pratique`,
    },
    { label: "Partager le planning du jour J avec le couple", done: hasTimeline, href: `/mariage/${input.weddingId}/jour` },
    {
      label: crewName ? trade.labels.crewBrief(crewName) : trade.labels.teamBrief,
      done: false,
      href: `/mariage/${input.weddingId}/equipe`,
    },
  ];

  const choiceRows = (choices.data ?? []) as {
    author_id: string;
    none_publication: boolean;
    withdrawn_at: string | null;
    usage_site: boolean;
    usage_social: boolean;
    usage_ads: boolean;
  }[];
  const { data: members } = await supabase
    .from("wedding_members")
    .select("user_id, member_role, profiles(full_name)")
    .eq("wedding_id", input.weddingId)
    .eq("member_role", "couple");
  const couple = (members ?? []) as unknown as { user_id: string; profiles: { full_name: string } | { full_name: string }[] | null }[];
  const names = [input.partnerOne, input.partnerTwo].filter(Boolean);
  const photoChoices = names.map((full, index) => {
    const first = full.split(/\s+/)[0] ?? full;
    const member = couple[index];
    const choice = member ? choiceRows.find((row) => row.author_id === member.user_id) : undefined;
    let status = "en attente";
    if (choice?.withdrawn_at || choice?.none_publication) status = "refusée";
    else if (choice && (choice.usage_site || choice.usage_social || choice.usage_ads)) status = "autorisée";
    return { name: first, status };
  });

  const docs = (requests.data ?? []).map((row) => ({
    label: row.title,
    status: row.status === "validated" ? "Validé" : row.status === "sent" ? "Reçu" : row.status === "correction" ? "À corriger" : "Demandé",
    href: `/mariage/${input.weddingId}/documents`,
  }));

  return {
    depositCents: depositAmount,
    remainingCents: remaining,
    paidCents,
    billedCents,
    totalCents: money.totalCents,
    depositPaid: money.depositPaid,
    invoiceLabel,
    invoiceHref: `/mariage/${input.weddingId}/devis`,
    balanceNote,
    steps,
    docs,
    photoChoices,
    signed,
  };
}
