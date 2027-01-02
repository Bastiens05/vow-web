import { cache } from "react";
import { notFound } from "next/navigation";
import type { AppRole, Json, Tables } from "@/lib/database.types";
import { formatLongDate, sortTimelineSlots, weddingTitle } from "@/lib/domain/format";
import { decodeMessageBody, publicNoticeBody } from "@/lib/domain/message-codec";
import { withoutHeroPhotos } from "@/lib/domain/hero-photo";
import { isOfferOption } from "@/lib/domain/offer-options";
import { createClient } from "@/lib/supabase/server";
import { requireSession, type SessionProfile } from "@/server/session";

export type WeddingCard = Tables<"weddings"> & { memberRole: AppRole; coupleJoined: boolean };

type MemberWithWedding = {
  member_role: AppRole;
  weddings: Tables<"weddings"> | Tables<"weddings">[] | null;
};

export const listMyWeddings = cache(async (userId: string): Promise<WeddingCard[]> => {
  const supabase = await createClient();
  const { data } = await supabase.from("wedding_members").select("member_role, weddings(*)").eq("user_id", userId);
  const rows = (data ?? []) as unknown as MemberWithWedding[];
  const cards = rows.flatMap((row) => {
    const wedding = Array.isArray(row.weddings) ? row.weddings[0] : row.weddings;
    if (!wedding) return [];
    return [{ ...wedding, memberRole: row.member_role, coupleJoined: false }];
  });
  const { data: staffIds } = await supabase.rpc("staff_wedding_ids");
  const missing = (staffIds ?? []).filter((id) => !cards.some((card) => card.id === id));
  if (missing.length > 0) {
    const { data: extra } = await supabase.from("weddings").select("*").in("id", missing);
    for (const wedding of extra ?? []) {
      cards.push({ ...wedding, memberRole: "vendor", coupleJoined: false });
    }
  }
  if (cards.length === 0) return [];
  const { data: couples } = await supabase
    .from("wedding_members")
    .select("wedding_id")
    .eq("member_role", "couple")
    .in(
      "wedding_id",
      cards.map((card) => card.id),
    );
  const joined = new Set((couples ?? []).map((row) => row.wedding_id));
  return cards.map((card) => ({ ...card, coupleJoined: joined.has(card.id) }));
});

export type MemberView = {
  userId: string;
  role: AppRole;
  fullName: string;
  email: string;
};

export type WeddingSpace = {
  session: SessionProfile;
  wedding: Tables<"weddings">;
  role: AppRole;
  actingAsCouple: boolean;
  host: boolean;
  members: MemberView[];
  title: string;
};

type MemberWithProfile = {
  user_id: string;
  member_role: AppRole;
  profiles: { full_name: string; email: string } | { full_name: string; email: string }[] | null;
};

export const getWeddingSpace = cache(async (weddingId: string): Promise<WeddingSpace> => {
  const session = await requireSession();
  const supabase = await createClient();
  const [weddingResult, membersResult] = await Promise.all([
    supabase.from("weddings").select("*").eq("id", weddingId).maybeSingle(),
    supabase
      .from("wedding_members")
      .select("user_id, member_role, profiles(full_name, email)")
      .eq("wedding_id", weddingId),
  ]);
  const wedding = weddingResult.data;
  if (!wedding) notFound();
  const rows = (membersResult.data ?? []) as unknown as MemberWithProfile[];
  const mine = rows.find((row) => row.user_id === session.userId);
  const { data: staff } = mine ? { data: false } : await supabase.rpc("is_wedding_staff", { p_wedding: weddingId });
  if (!mine && !staff) notFound();
  const members: MemberView[] = rows.map((row) => {
    const profile = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
    return {
      userId: row.user_id,
      role: row.member_role,
      fullName: profile?.full_name || "Membre",
      email: profile?.email ?? "",
    };
  });

  const actingAsCouple = Boolean(
    mine &&
      (mine.member_role === "couple" ||
        (wedding.is_demo && wedding.couple_preview && wedding.created_by === session.userId)),
  );

  return {
    session,
    wedding,
    role: mine?.member_role ?? "vendor",
    actingAsCouple,
    host: Boolean(mine && mine.member_role === "vendor" && !actingAsCouple),
    members,
    title: weddingTitle(wedding.partner_one_name, wedding.partner_two_name),
  };
});

export type MessageView = {
  id: string;
  body: string;
  createdAt: string;
  authorId: string;
  authorName: string;
  mine: boolean;
  fileName?: string | null;
  fileUrl?: string | null;
};

export async function listMessages(
  weddingId: string,
  userId: string,
  vendorUserId?: string,
  channel: "couple" | "team" = "couple",
): Promise<MessageView[]> {
  const supabase = await createClient();
  let query = supabase.from("messages").select("*").eq("wedding_id", weddingId).order("created_at", { ascending: true });
  if (vendorUserId) query = query.eq("vendor_user_id", vendorUserId);
  const { data: messages } = await query;
  const visible = (messages ?? []).filter((message) => decodeMessageBody(message.body).team === (channel === "team"));
  const authorIds = [...new Set(visible.map((message) => message.author_id))];
  const { data: profiles } = authorIds.length
    ? await supabase.from("profiles").select("id, full_name").in("id", authorIds)
    : { data: [] };
  const names = new Map((profiles ?? []).map((profile) => [profile.id, profile.full_name]));
  const filePaths = visible.flatMap((message) => {
    const decoded = decodeMessageBody(message.body);
    return decoded.file ? [decoded.file.path] : [];
  });
  const signedFiles = filePaths.length
    ? await supabase.storage.from("wedding-documents").createSignedUrls(filePaths, 60 * 30)
    : { data: [] };
  const fileUrls = new Map((signedFiles.data ?? []).map((row) => [row.path, row.signedUrl]));
  return visible.map((message) => {
      const decoded = decodeMessageBody(message.body);
      const fileUrl = decoded.file ? fileUrls.get(decoded.file.path) ?? null : null;
      return {
        id: message.id,
        body: decoded.text || decoded.file?.name || "",
        createdAt: message.created_at,
        authorId: message.author_id,
        authorName: names.get(message.author_id) || "Membre",
        mine: message.author_id === userId,
        fileName: decoded.file?.name ?? null,
        fileUrl,
      };
  });
}

export type InboxThread = {
  weddingId: string;
  title: string;
  body: string;
  createdAt: string;
  unread: boolean;
  photo: string | null;
  initials: string;
  dateLabel: string;
  place: string;
  prospect: boolean;
  hasTeam: boolean;
  leadId: string | null;
};

function decodeInboxBody(body: string): string {
  const decoded = decodeMessageBody(body);
  return decoded.text || decoded.file?.name || "Pièce jointe";
}

function coupleInitials(title: string): string {
  const parts = title
    .split("&")
    .map((part) => part.trim())
    .filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
  return title.replace(/\s+/g, "").slice(0, 2).toUpperCase() || "M";
}

export async function listInbox(userId: string): Promise<InboxThread[]> {
  const supabase = await createClient();
  const weddings = (await listMyWeddings(userId)).filter((wedding) => !wedding.is_demo);
  const weddingIds = weddings.map((wedding) => wedding.id);
  const [{ data: messages }, { data: deliveries }, { data: crew }, { data: vendor }] = await Promise.all([
    weddingIds.length
      ? supabase
          .from("messages")
          .select("id, body, created_at, author_id, vendor_user_id, wedding_id")
          .in("wedding_id", weddingIds)
          .order("created_at", { ascending: false })
          .limit(200)
      : Promise.resolve({ data: [] }),
    weddingIds.length
      ? supabase.from("deliveries").select("id, wedding_id").in("wedding_id", weddingIds)
      : Promise.resolve({ data: [] }),
    weddingIds.length
      ? supabase.from("crew_assignments").select("wedding_id").in("wedding_id", weddingIds)
      : Promise.resolve({ data: [] as { wedding_id: string }[] }),
    supabase.from("vendor_profiles").select("id").eq("user_id", userId).maybeSingle(),
  ]);
  const deliveryIds = (deliveries ?? []).map((row) => row.id);
  const { data: files } = deliveryIds.length
    ? await supabase.from("delivery_files").select("delivery_id, storage_path, mime_type").in("delivery_id", deliveryIds)
    : { data: [] };
  const photoJobs = (deliveries ?? []).flatMap((delivery) => {
    const file = (files ?? []).find((row) => row.delivery_id === delivery.id && row.mime_type.startsWith("image/"));
    return file ? [{ weddingId: delivery.wedding_id, path: file.storage_path }] : [];
  });
  const signedPhotos = await Promise.all(
    photoJobs.map(async (job) => {
      const signed = await supabase.storage.from("wedding-gallery").createSignedUrl(job.path, 60 * 30);
      return { weddingId: job.weddingId, url: signed.data?.signedUrl ?? null };
    }),
  );
  const photoByWedding = new Map<string, string>();
  for (const photo of signedPhotos) {
    if (photo.url && !photoByWedding.has(photo.weddingId)) photoByWedding.set(photo.weddingId, photo.url);
  }
  const teamWeddings = new Set((crew ?? []).map((row) => row.wedding_id));
  const rows = messages ?? [];
  const readIds = await messageReadIds(rows.map((row) => row.id));
  const latest = new Map<string, (typeof rows)[number]>();
  for (const row of rows) {
    if (!latest.has(row.wedding_id)) latest.set(row.wedding_id, row);
  }
  const threads: InboxThread[] = weddings.map((wedding) => {
    const last = latest.get(wedding.id);
    const title = weddingTitle(wedding.partner_one_name, wedding.partner_two_name);
    const threadMessages = rows
      .filter((item) => item.wedding_id === wedding.id)
      .map((item) => ({ id: item.id, authorId: item.author_id, vendorUserId: item.vendor_user_id }));
    return {
      weddingId: wedding.id,
      title,
      body: last ? decodeInboxBody(last.body) : "Aucun message pour l'instant.",
      createdAt: last?.created_at ?? wedding.created_at,
      unread: threadMessages.some((message) => message.authorId !== userId && (readIds === null || !readIds.has(message.id))),
      photo: photoByWedding.get(wedding.id) ?? null,
      initials: coupleInitials(title),
      dateLabel: wedding.wedding_date ? formatLongDate(wedding.wedding_date) : "Date à fixer",
      place: wedding.venue_city || wedding.venue_name || "",
      prospect: !wedding.coupleJoined,
      hasTeam: teamWeddings.has(wedding.id),
      leadId: null,
    };
  });
  if (vendor?.id) {
    const { data: leads } = await supabase
      .from("leads")
      .select("id, full_names, message, created_at, wedding_date, place, wedding_id, status")
      .eq("vendor_id", vendor.id)
      .is("wedding_id", null)
      .order("created_at", { ascending: false });
    for (const lead of leads ?? []) {
      threads.push({
        weddingId: `lead:${lead.id}`,
        title: lead.full_names,
        body: lead.message || "Nouvelle demande",
        createdAt: lead.created_at,
        unread: lead.status === "nouvelle" || lead.status === "new",
        photo: null,
        initials: coupleInitials(lead.full_names),
        dateLabel: lead.wedding_date ? formatLongDate(lead.wedding_date) : "Prospect",
        place: lead.place || "Formulaire du site",
        prospect: true,
        hasTeam: false,
        leadId: lead.id,
      });
    }
  }
  return threads.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export const countUnreadMessages = cache(async (userId: string) => {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("unread_message_count");
  if (!error && typeof data === "number") return data;
  return (await latestUnreadAlert(userId)) ? 1 : 0;
});

export async function messageReadIds(ids: string[]): Promise<Set<string> | null> {
  if (ids.length === 0) return new Set();
  const supabase = await createClient();
  const { data, error } = await supabase.from("message_reads").select("message_id").in("message_id", ids);
  if (error) return null;
  return new Set((data ?? []).map((row) => row.message_id));
}

export async function getCoupleFocus(weddingId: string) {
  const supabase = await createClient();
  const [practical, groups, guests, slots, documents, signatures, members] = await Promise.all([
    supabase.from("wedding_practical").select("postal_address, partner_one_phone, ceremony_address").eq("wedding_id", weddingId).maybeSingle(),
    supabase.from("photo_groups").select("id").eq("wedding_id", weddingId).limit(1),
    supabase.from("guests").select("id").eq("wedding_id", weddingId).limit(1),
    supabase.from("timeline_slots").select("id").eq("wedding_id", weddingId).limit(1),
    supabase.from("documents").select("id").eq("wedding_id", weddingId).limit(1),
    supabase.from("signature_requests").select("id").eq("wedding_id", weddingId).eq("status", "pending").limit(1),
    supabase.from("wedding_members").select("user_id").eq("wedding_id", weddingId).eq("member_role", "vendor"),
  ]);
  const vendorIds = (members.data ?? []).map((member) => member.user_id);
  const { data: profiles } = vendorIds.length
    ? await supabase.from("vendor_profiles").select("category").in("user_id", vendorIds)
    : { data: [] as { category: string }[] };
  const categories = (profiles ?? []).map((profile) => profile.category);
  const sheet = practical.data;
  return {
    hasPractical: Boolean(sheet && (sheet.postal_address || sheet.partner_one_phone || sheet.ceremony_address)),
    needsPhotos: categories.some((category) => ["photographer", "videographer", "planner"].includes(category)),
    hasPhotos: (groups.data ?? []).length > 0,
    needsGuests: categories.some((category) => ["caterer", "venue", "planner"].includes(category)),
    hasGuests: (guests.data ?? []).length > 0,
    hasTimeline: (slots.data ?? []).length > 0,
    hasDocument: (documents.data ?? []).length > 0,
    pendingSignature: (signatures.data ?? []).length > 0,
  };
}

export const listDocuments = cache(async (weddingId: string) => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("documents")
    .select("*")
    .eq("wedding_id", weddingId)
    .order("created_at", { ascending: false });
  return data ?? [];
});

export type CommentView = {
  id: string;
  body: string;
  createdAt: string;
  authorName: string;
  mine: boolean;
};

export type SlotView = {
  id: string;
  title: string;
  startsAt: string;
  place: string;
  notes: string;
  sortOrder: number;
  createdAt: string;
  comments: CommentView[];
  assigneeIds: string[];
  ready: boolean;
};

export async function listTimeline(weddingId: string, userId: string): Promise<SlotView[]> {
  const supabase = await createClient();
  const { data: slots } = await supabase.from("timeline_slots").select("*").eq("wedding_id", weddingId);
  const slotIds = (slots ?? []).map((slot) => slot.id);
  const [{ data: comments }, { data: assignees }, { data: ready }] = await Promise.all([
    slotIds.length
      ? supabase.from("timeline_comments").select("*").in("slot_id", slotIds).order("created_at", { ascending: true })
      : Promise.resolve({ data: [] as { id: string; slot_id: string; author_id: string; body: string; created_at: string }[] }),
    slotIds.length
      ? supabase.from("timeline_assignees").select("slot_id, user_id").in("slot_id", slotIds)
      : Promise.resolve({ data: [] as { slot_id: string; user_id: string }[] }),
    slotIds.length
      ? supabase.from("timeline_ready").select("slot_id").in("slot_id", slotIds)
      : Promise.resolve({ data: [] as { slot_id: string }[] }),
  ]);
  const authorIds = [
    ...new Set([
      ...(slots ?? []).map((slot) => slot.created_by),
      ...(comments ?? []).map((comment) => comment.author_id),
      ...(assignees ?? []).map((row) => row.user_id),
    ]),
  ];
  const { data: profiles } = authorIds.length
    ? await supabase.from("profiles").select("id, full_name").in("id", authorIds)
    : { data: [] };
  const names = new Map((profiles ?? []).map((profile) => [profile.id, profile.full_name]));
  const commentsBySlot = new Map<string, CommentView[]>();
  for (const comment of comments ?? []) {
    const list = commentsBySlot.get(comment.slot_id) ?? [];
    list.push({
      id: comment.id,
      body: comment.body,
      createdAt: comment.created_at,
      authorName: names.get(comment.author_id) || "Membre",
      mine: comment.author_id === userId,
    });
    commentsBySlot.set(comment.slot_id, list);
  }
  const readyIds = new Set((ready ?? []).map((row) => row.slot_id));
  const assigneesBySlot = new Map<string, string[]>();
  for (const row of assignees ?? []) {
    const list = assigneesBySlot.get(row.slot_id) ?? [];
    list.push(row.user_id);
    assigneesBySlot.set(row.slot_id, list);
  }
  const views = (slots ?? []).map((slot) => ({
    id: slot.id,
    title: slot.title,
    startsAt: slot.starts_at,
    place: slot.place,
    notes: slot.notes,
    sortOrder: slot.sort_order,
    createdAt: slot.created_at,
    comments: commentsBySlot.get(slot.id) ?? [],
    assigneeIds: assigneesBySlot.get(slot.id) ?? [],
    ready: readyIds.has(slot.id),
  }));
  return sortTimelineSlots(views);
}

export async function listInvitations(weddingId: string) {
  const supabase = await createClient();
  const { data } = await supabase.rpc("list_sent_invitations", { p_wedding: weddingId });
  return data ?? [];
}

export async function getVendorEditor(userId: string) {
  const supabase = await createClient();
  const { data: vendor } = await supabase.from("vendor_profiles").select("*").eq("user_id", userId).maybeSingle();
  if (!vendor) return { vendor: null, offers: [], photos: [] };
  const [{ data: offers }, { data: photos }] = await Promise.all([
    supabase.from("vendor_offers").select("*").eq("vendor_id", vendor.id).order("sort_order").order("created_at"),
    supabase.from("vendor_photos").select("*").eq("vendor_id", vendor.id).order("sort_order").order("created_at"),
  ]);
  return {
    vendor,
    offers: (offers ?? []).filter((offer) => !isOfferOption(offer)),
    photos: withoutHeroPhotos(photos ?? []),
  };
}

export type PracticalRow = Tables<"wedding_practical">;
export type PhotoGroupRow = Tables<"photo_groups">;
export type GuestRow = Tables<"guests">;

export async function getPracticalSheet(
  weddingId: string,
  access: { photos: boolean; guests: boolean } = { photos: true, guests: true },
) {
  const supabase = await createClient();
  const [practical, groups, guests] = await Promise.all([
    supabase.from("wedding_practical").select("*").eq("wedding_id", weddingId).maybeSingle(),
    access.photos
      ? supabase.from("photo_groups").select("*").eq("wedding_id", weddingId).order("sort_order").order("created_at")
      : Promise.resolve({ data: [] as Tables<"photo_groups">[] }),
    access.guests
      ? supabase.from("guests").select("*").eq("wedding_id", weddingId).order("sort_order").order("full_name")
      : Promise.resolve({ data: [] as Tables<"guests">[] }),
  ]);
  return {
    practical: practical.data,
    groups: groups.data ?? [],
    guests: guests.data ?? [],
  };
}

export async function getDashboardSignals(weddingIds: string[]) {
  if (weddingIds.length === 0) {
    return { coupleJoined: false, hasTimeline: false, hasDocument: false, hasPractical: false, hasPhotoGroups: false, hasGuests: false };
  }
  const primary = weddingIds[0];
  const supabase = await createClient();
  const [members, slots, documents, practical, groups, guests] = await Promise.all([
    supabase.from("wedding_members").select("user_id").eq("wedding_id", primary).eq("member_role", "couple"),
    supabase.from("timeline_slots").select("id").eq("wedding_id", primary).limit(1),
    supabase.from("documents").select("id").eq("wedding_id", primary).limit(1),
    supabase.from("wedding_practical").select("wedding_id, postal_address, partner_one_phone, key_contacts").eq("wedding_id", primary).maybeSingle(),
    supabase.from("photo_groups").select("id").eq("wedding_id", primary).limit(1),
    supabase.from("guests").select("id").eq("wedding_id", primary).limit(1),
  ]);
  const sheet = practical.data;
  const hasPractical = Boolean(
    sheet && (sheet.postal_address || sheet.partner_one_phone || sheet.key_contacts),
  );
  return {
    coupleJoined: (members.data ?? []).length > 0,
    hasTimeline: (slots.data ?? []).length > 0,
    hasDocument: (documents.data ?? []).length > 0,
    hasPractical,
    hasPhotoGroups: (groups.data ?? []).length > 0,
    hasGuests: (guests.data ?? []).length > 0,
  };
}

export const countUnreadAlerts = cache(async (userId: string) => {
  const supabase = await createClient();
  const [{ data: notes }, { data: offers }, { data: signups }, { data: invites }] = await Promise.all([
    supabase
      .from("wedding_notifications")
      .select("id, body, author_id, recipient_user_id, kind")
      .order("created_at", { ascending: false })
      .limit(40),
    supabase.from("grant_notices").select("id, seen_at, activated_at").is("activated_at", null),
    supabase.from("admin_notices").select("id").order("created_at", { ascending: false }).limit(10),
    supabase.rpc("my_pending_invitations"),
  ]);
  const { data: feedbackNotices } = await supabase.from("beta_feedback_notices" as never).select("id").order("created_at", { ascending: false }).limit(10);
  const { data: applicationNotices } = await supabase.from("tester_application_notices" as never).select("id").order("created_at", { ascending: false }).limit(10);
  const others = (notes ?? []).filter(
    (note) =>
      note.recipient_user_id === userId ||
      (note.recipient_user_id == null && note.author_id !== userId && note.kind !== "message"),
  );
  const ids = others.map((note) => note.id);
  const { data: reads } = ids.length
    ? await supabase.from("notification_reads").select("notification_id").in("notification_id", ids)
    : { data: [] };
  const seen = new Set((reads ?? []).map((row) => row.notification_id));
  const unreadNotes = others.filter((note) => !seen.has(note.id)).length;
  const pendingOffers = (offers ?? []).filter((offer) => !offer.seen_at).length;
  const signupIds = (signups ?? []).map((notice) => notice.id);
  const { data: seenSignups } = signupIds.length
    ? await supabase.from("admin_notice_reads").select("notice_id").in("notice_id", signupIds)
    : { data: [] };
  const seenSignupIds = new Set((seenSignups ?? []).map((row) => row.notice_id));
  const freshSignups = (signups ?? []).filter((notice) => !seenSignupIds.has(notice.id)).length;
  const feedbackIds = ((feedbackNotices ?? []) as { id: string }[]).map((notice) => notice.id);
  const { data: seenFeedback } = feedbackIds.length
    ? await supabase.from("beta_feedback_notice_reads" as never).select("notice_id").in("notice_id", feedbackIds)
    : { data: [] };
  const seenFeedbackIds = new Set(((seenFeedback ?? []) as { notice_id: string }[]).map((row) => row.notice_id));
  const freshFeedback = feedbackIds.filter((id) => !seenFeedbackIds.has(id)).length;
  const applicationIds = ((applicationNotices ?? []) as { id: string }[]).map((notice) => notice.id);
  const { data: seenApplications } = applicationIds.length
    ? await supabase.from("tester_application_notice_reads" as never).select("notice_id").in("notice_id", applicationIds)
    : { data: [] };
  const seenApplicationIds = new Set(((seenApplications ?? []) as { notice_id: string }[]).map((row) => row.notice_id));
  const freshApplications = applicationIds.filter((id) => !seenApplicationIds.has(id)).length;
  return unreadNotes + pendingOffers + freshSignups + freshFeedback + freshApplications + (invites ?? []).length;
});

export const latestUnreadAlert = cache(async (userId: string) => {
  const supabase = await createClient();
  const { data: signups } = await supabase
    .from("admin_notices")
    .select("id, body, href")
    .order("created_at", { ascending: false })
    .limit(10);
  const { data: applicationNotices } = await supabase
    .from("tester_application_notices" as never)
    .select("id, body, href")
    .order("created_at", { ascending: false })
    .limit(10);
  const applicationRows = (applicationNotices ?? []) as { id: string; body: string; href: string }[];
  if (applicationRows.length > 0) {
    const { data: seenApplications } = await supabase
      .from("tester_application_notice_reads" as never)
      .select("notice_id")
      .in(
        "notice_id",
        applicationRows.map((notice) => notice.id),
      );
    const seenApplicationIds = new Set(((seenApplications ?? []) as { notice_id: string }[]).map((row) => row.notice_id));
    const freshApplication = applicationRows.find((notice) => !seenApplicationIds.has(notice.id));
    if (freshApplication) return { id: freshApplication.id, body: freshApplication.body, author_id: "", href: freshApplication.href };
  }
  const { data: feedbackNotices } = await supabase
    .from("beta_feedback_notices" as never)
    .select("id, body, href")
    .order("created_at", { ascending: false })
    .limit(10);
  const feedbackRows = (feedbackNotices ?? []) as { id: string; body: string; href: string }[];
  if (feedbackRows.length > 0) {
    const { data: seenFeedback } = await supabase
      .from("beta_feedback_notice_reads" as never)
      .select("notice_id")
      .in(
        "notice_id",
        feedbackRows.map((notice) => notice.id),
      );
    const seenFeedbackIds = new Set(((seenFeedback ?? []) as { notice_id: string }[]).map((row) => row.notice_id));
    const freshFeedback = feedbackRows.find((notice) => !seenFeedbackIds.has(notice.id));
    if (freshFeedback) return { id: freshFeedback.id, body: freshFeedback.body, author_id: "", href: freshFeedback.href };
  }
  if (signups && signups.length > 0) {
    const { data: seenSignups } = await supabase
      .from("admin_notice_reads")
      .select("notice_id")
      .in(
        "notice_id",
        signups.map((notice) => notice.id),
      );
    const seenIds = new Set((seenSignups ?? []).map((row) => row.notice_id));
    const freshSignup = signups.find((notice) => !seenIds.has(notice.id));
    if (freshSignup) return { id: freshSignup.id, body: freshSignup.body, author_id: "", href: freshSignup.href };
  }
  const { data: offers } = await supabase
    .from("grant_notices")
    .select("id, body")
    .is("activated_at", null)
    .is("seen_at", null)
    .order("created_at", { ascending: false })
    .limit(1);
  const offer = offers?.[0];
  if (offer) return { id: offer.id, body: offer.body, author_id: "", href: "/nouveautes" };
  const { data: notes } = await supabase
    .from("wedding_notifications")
    .select("id, body, author_id, recipient_user_id, kind")
    .order("created_at", { ascending: false })
    .limit(20);
  const others = (notes ?? []).filter(
    (note) =>
      note.recipient_user_id === userId ||
      (note.recipient_user_id == null && note.author_id !== userId && note.kind !== "message"),
  );
  if (others.length === 0) return null;
  const ids = others.map((note) => note.id);
  const { data: reads } = await supabase.from("notification_reads").select("notification_id").in("notification_id", ids);
  const seen = new Set((reads ?? []).map((row) => row.notification_id));
  const unread = others.filter((item) => !seen.has(item.id));
  const asksForDocument = unread.some((item) => item.body.includes("vous demande"));
  let openRequests = 0;
  if (asksForDocument) {
    const { count } = await supabase
      .from("wedding_document_requests")
      .select("id", { count: "exact", head: true })
      .in("status", ["needed", "correction"]);
    openRequests = count ?? 0;
  }
  const note = unread.find((item) => openRequests > 0 || !item.body.includes("vous demande"));
  return note ? { ...note, body: publicNoticeBody(note.body), href: null } : null;
});

export async function getPublicVendor(slug: string) {
  const supabase = await createClient();
  const { data: vendor } = await supabase.from("vendor_profiles").select("*").eq("slug", slug).maybeSingle();
  if (!vendor) return null;
  const [{ data: offers }, { data: photos }] = await Promise.all([
    supabase.from("vendor_offers").select("*").eq("vendor_id", vendor.id).order("sort_order").order("created_at"),
    supabase.from("vendor_photos").select("*").eq("vendor_id", vendor.id).order("sort_order").order("created_at"),
  ]);
  return {
    vendor,
    offers: (offers ?? []).filter((offer) => !isOfferOption(offer)),
    photos: withoutHeroPhotos(photos ?? []),
  };
}

export type InvitationPreview =
  | { status: "missing" }
  | { status: "expired" }
  | { status: "accepted"; weddingId: string; role: AppRole }
  | {
      status: "pending";
      email: string;
      role: AppRole;
      weddingId: string;
      partnerOne: string;
      partnerOneLast: string;
      partnerTwo: string;
      partnerTwoLast: string;
      weddingDate: string;
      venueName: string;
      venueCity: string;
    };

export async function previewInvitation(token: string): Promise<InvitationPreview> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("preview_invitation", { p_token: token });
  if (error || !data) return { status: "missing" };
  return parsePreview(data);
}

function parsePreview(value: Json): InvitationPreview {
  if (!value || typeof value !== "object" || Array.isArray(value)) return { status: "missing" };
  const status = value.status;
  const role = value.role === "vendor" || value.role === "couple" ? value.role : null;
  if (status === "expired") return { status: "expired" };
  if (status === "accepted" && typeof value.wedding_id === "string" && role) {
    return { status: "accepted", weddingId: value.wedding_id, role };
  }
  if (
    status === "pending" &&
    role &&
    typeof value.email === "string" &&
    typeof value.wedding_id === "string" &&
    typeof value.partner_one === "string" &&
    typeof value.partner_two === "string"
  ) {
    return {
      status: "pending",
      email: value.email,
      role,
      weddingId: value.wedding_id,
      partnerOne: value.partner_one,
      partnerOneLast: typeof value.partner_one_last === "string" ? value.partner_one_last : "",
      partnerTwo: value.partner_two,
      partnerTwoLast: typeof value.partner_two_last === "string" ? value.partner_two_last : "",
      weddingDate: typeof value.wedding_date === "string" ? value.wedding_date : "",
      venueName: typeof value.venue_name === "string" ? value.venue_name : "",
      venueCity: typeof value.venue_city === "string" ? value.venue_city : "",
    };
  }
  return { status: "missing" };
}
