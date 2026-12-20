import { cache } from "react";
import { joinNoticeVisible, type NoticeViewerRole } from "@/lib/domain/notices";
import { notFound } from "next/navigation";
import type { AppRole, Json, Tables } from "@/lib/database.types";
import { writableWeddingIds } from "@/lib/domain/billing";
import { sortTimelineSlots, todayIso, weddingTitle } from "@/lib/domain/format";
import { sessionAccess } from "@/server/access";
import { createClient } from "@/lib/supabase/server";
import { getSession, requireSession, type SessionProfile } from "@/server/session";
import { serviceClient } from "@/server/service";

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
  readOnly: boolean;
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

  let readOnly = false;
  if (session.profile.role === "vendor" && !actingAsCouple) {
    const access = sessionAccess(session);
    const writable = writableWeddingIds(
      (await listMyWeddings(session.userId)).map((card) => ({
        id: card.id,
        weddingDate: card.wedding_date,
        isDemo: card.is_demo,
      })),
      access.weddingLimit,
      todayIso(),
    );
    readOnly = writable !== null && !writable.has(wedding.id);
  }

  return {
    session,
    wedding,
    role: mine?.member_role ?? "vendor",
    actingAsCouple,
    host: Boolean(mine && mine.member_role === "vendor" && !actingAsCouple),
    members,
    title: weddingTitle(wedding.partner_one_name, wedding.partner_two_name),
    readOnly,
  };
});

export type MessageView = {
  id: string;
  body: string;
  createdAt: string;
  authorId: string;
  authorName: string;
  mine: boolean;
};

export async function listMessages(weddingId: string, userId: string, vendorUserId?: string): Promise<MessageView[]> {
  const supabase = await createClient();
  let query = supabase.from("messages").select("*").eq("wedding_id", weddingId).order("created_at", { ascending: true });
  if (vendorUserId) query = query.eq("vendor_user_id", vendorUserId);
  const { data: messages } = await query;
  const authorIds = [...new Set((messages ?? []).map((message) => message.author_id))];
  const { data: profiles } = authorIds.length
    ? await supabase.from("profiles").select("id, full_name").in("id", authorIds)
    : { data: [] };
  const names = new Map((profiles ?? []).map((profile) => [profile.id, profile.full_name]));
  return (messages ?? []).map((message) => ({
    id: message.id,
    body: message.body,
    createdAt: message.created_at,
    authorId: message.author_id,
    authorName: names.get(message.author_id) || "Membre",
    mine: message.author_id === userId,
  }));
}

export type InboxThread = {
  weddingId: string;
  title: string;
  body: string;
  createdAt: string;
  unread: boolean;
};

export async function listInbox(userId: string): Promise<InboxThread[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("messages")
    .select("id, body, created_at, author_id, vendor_user_id, wedding_id, weddings(partner_one_name, partner_two_name)")
    .order("created_at", { ascending: false })
    .limit(80);
  const rows = data ?? [];
  const readIds = await messageReadIds(rows.map((row) => row.id));
  const seen = new Set<string>();
  const threads: InboxThread[] = [];
  for (const row of rows) {
    if (seen.has(row.wedding_id)) continue;
    seen.add(row.wedding_id);
    const wedding = Array.isArray(row.weddings) ? row.weddings[0] : row.weddings;
    const threadMessages = rows
      .filter((item) => item.wedding_id === row.wedding_id)
      .map((item) => ({ id: item.id, authorId: item.author_id, vendorUserId: item.vendor_user_id }));
    threads.push({
      weddingId: row.wedding_id,
      title: wedding ? weddingTitle(wedding.partner_one_name, wedding.partner_two_name) : "Mariage",
      body: row.body,
      createdAt: row.created_at,
      unread: threadMessages.some((message) => message.authorId !== userId && (readIds === null || !readIds.has(message.id))),
    });
  }
  return threads;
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

export async function listDocuments(weddingId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("documents")
    .select("*")
    .eq("wedding_id", weddingId)
    .order("created_at", { ascending: false });
  return data ?? [];
}

/** Same rows as the Documents page: the couple sees every file, a vendor only their own and those shared with them. */
export async function listVisibleDocuments(weddingId: string, userId: string, couple: boolean) {
  const rows = await listDocuments(weddingId);
  if (couple) return rows;
  const supabase = await createClient();
  const shared = await (supabase.from("document_shares" as never) as unknown as {
    select: (columns: string) => {
      eq: (column: string, value: string) => Promise<{ data: { document_id: string }[] | null }>;
    };
  })
    .select("document_id")
    .eq("vendor_user_id", userId);
  const sharedIds = new Set((shared.data ?? []).map((row) => row.document_id));
  return rows.filter((row) => row.uploaded_by === userId || sharedIds.has(row.id));
}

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

function missingInvitationCards(error: { code?: string; message?: string } | null): boolean {
  const message = error?.message ?? "";
  return error?.code === "PGRST202" || error?.code === "42883" || /schema cache|could not find the function|does not exist/i.test(message);
}

export async function listInvitations(weddingId: string) {
  const supabase = await createClient();
  const session = await getSession();
  if (session?.profile.role === "couple") {
    const cards = await supabase.rpc("couple_invitation_cards", { p_wedding: weddingId });
    if (!cards.error && cards.data) {
      return cards.data.map((row) => ({
        id: row.id,
        wedding_id: row.wedding_id,
        email: row.email ?? "",
        token: row.token,
        invited_role: row.invited_role,
        invited_by: row.invited_by,
        expires_at: row.expires_at,
        accepted_at: row.accepted_at,
        accepted_by: row.accepted_by,
        invitee_name: row.invitee_name,
        invitee_trade: row.invitee_trade,
        invite_source: row.invite_source,
        created_at: row.created_at,
      }));
    }
    if (cards.error && !missingInvitationCards(cards.error)) return [];
  }
  if (session) {
    const cards = await supabase.rpc("vendor_invitation_cards", { p_wedding: weddingId });
    if (!cards.error && cards.data) {
      return cards.data.map((row) => ({
        id: row.id,
        wedding_id: row.wedding_id,
        email: row.email ?? "",
        token: row.token,
        invited_role: row.invited_role,
        invited_by: row.invited_by,
        expires_at: row.expires_at,
        accepted_at: row.accepted_at,
        accepted_by: row.accepted_by,
        invitee_name: row.invitee_name,
        invitee_trade: row.invitee_trade,
        invite_source: row.invite_source,
        created_at: row.created_at,
      }));
    }
    const { data: member } = await supabase
      .from("wedding_members")
      .select("user_id")
      .eq("wedding_id", weddingId)
      .eq("user_id", session.userId)
      .maybeSingle();
    const admin = member ? serviceClient() : null;
    if (admin) {
      const issued = await admin
        .from("invitations")
        .select("id, wedding_id, email, token, invited_role, invited_by, expires_at, accepted_at, accepted_by, invitee_name, invitee_trade, invite_source, created_at")
        .eq("wedding_id", weddingId)
        .eq("invited_by", session.userId)
        .order("created_at", { ascending: false });
      if (!issued.error) return issued.data ?? [];
    }
  }
  const { data } = await supabase
    .from("invitations")
    .select("id, wedding_id, email, invited_role, invited_by, expires_at, accepted_at, accepted_by, invitee_name, invitee_trade, invite_source, created_at")
    .eq("wedding_id", weddingId)
    .order("created_at", { ascending: false });
  return (data ?? []).map((row) => ({ ...row, token: "" }));
}

export async function getVendorEditor(userId: string) {
  const supabase = await createClient();
  const { data: vendor } = await supabase.from("vendor_profiles").select("*").eq("user_id", userId).maybeSingle();
  if (!vendor) return { vendor: null, offers: [], photos: [] };
  const [{ data: offers }, { data: photos }] = await Promise.all([
    supabase.from("vendor_offers").select("*").eq("vendor_id", vendor.id).order("sort_order").order("created_at"),
    supabase.from("vendor_photos").select("*").eq("vendor_id", vendor.id).order("sort_order").order("created_at"),
  ]);
  return { vendor, offers: offers ?? [], photos: photos ?? [] };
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

export const latestUnreadAlert = cache(async (userId: string) => {
  const supabase = await createClient();
  // Les avis d'inscription (admin_notices) restent sur /admin. Jamais ici, même pour un admin.
  const { data: offers } = await supabase
    .from("grant_notices")
    .select("id, body")
    .is("activated_at", null)
    .is("seen_at", null)
    .order("created_at", { ascending: false })
    .limit(1);
  const offer = offers?.[0];
  if (offer) return { id: offer.id, body: offer.body, href: "/nouveautes", source: "grant" as const };
  const [{ data: profile }, { data: memberships }, { data: notes }] = await Promise.all([
    supabase.from("profiles").select("role").eq("id", userId).maybeSingle(),
    supabase.from("wedding_members").select("wedding_id, created_at").eq("user_id", userId),
    supabase.from("wedding_notifications").select("id, body, author_id, wedding_id, created_at").order("created_at", { ascending: false }).limit(20),
  ]);
  const role: NoticeViewerRole = profile?.role === "couple" ? "couple" : "vendor";
  const joinedAt = new Map((memberships ?? []).map((row) => [row.wedding_id, row.created_at]));
  const others = (notes ?? []).filter((note) =>
    joinNoticeVisible({
      body: note.body,
      authorId: note.author_id,
      viewerId: userId,
      viewerRole: role,
      noticeAt: note.created_at,
      membershipAt: joinedAt.get(note.wedding_id) ?? null,
    }),
  );
  if (others.length === 0) return null;
  const ids = others.map((note) => note.id);
  const { data: reads } = await supabase.from("notification_reads").select("notification_id").in("notification_id", ids);
  const seen = new Set((reads ?? []).map((row) => row.notification_id));
  const note = others.find((item) => !seen.has(item.id));
  return note ? { id: note.id, body: note.body, href: null, source: "wedding" as const } : null;
});

export async function getPublicVendor(slug: string) {
  const supabase = await createClient();
  const { data: vendor } = await supabase.from("vendor_profiles").select("*").eq("slug", slug).maybeSingle();
  if (!vendor) return null;
  const [{ data: offers }, { data: photos }] = await Promise.all([
    supabase.from("vendor_offers").select("*").eq("vendor_id", vendor.id).order("sort_order").order("created_at"),
    supabase.from("vendor_photos").select("*").eq("vendor_id", vendor.id).order("sort_order").order("created_at"),
  ]);
  return { vendor, offers: offers ?? [], photos: photos ?? [] };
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
      trade: string;
      inviteeName: string;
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
      trade: typeof value.invitee_trade === "string" ? value.invitee_trade : "",
      inviteeName: typeof value.invitee_name === "string" ? value.invitee_name : "",
    };
  }
  return { status: "missing" };
}
