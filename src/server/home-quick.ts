import { nextMoment } from "@/lib/domain/home-apps";
import { parisClockMinutes } from "@/lib/domain/day";
import { createClient } from "@/lib/supabase/server";

export type HomeQuick = {
  nextMoment: { title: string; time: string } | null;
  reply: { vendorUserId: string; name: string } | null;
  shot: { id: string; title: string } | null;
  guest: { id: string; name: string } | null;
  tables: { id: string; name: string }[];
  document: { id: string; name: string } | null;
  canAddGuest: boolean;
  canSeat: boolean;
  canToggleShot: boolean;
  familyGuests?: { id: string; name: string }[];
  songs?: { id: string; title: string; moment: string }[];
  canInvite?: boolean;
  canAsk?: boolean;
};

export async function loadHomeQuick(input: {
  weddingId: string;
  userId: string;
  role: "couple" | "vendor";
  canAddGuest: boolean;
  canSeat: boolean;
  canToggleShot: boolean;
  canAsk?: boolean;
}): Promise<HomeQuick> {
  const supabase = await createClient();
  const [slots, shots, guests, seated, tables, documents, message, directory, songs] = await Promise.all([
    supabase.from("timeline_slots").select("title, starts_at").eq("wedding_id", input.weddingId),
    input.canToggleShot
      ? supabase.from("shot_items").select("id, title").eq("wedding_id", input.weddingId).is("done_at", null).order("sort_order").limit(1)
      : Promise.resolve({ data: [] as { id: string; title: string }[] }),
    input.canAddGuest || input.canSeat
      ? supabase.from("guests").select("id, full_name").eq("wedding_id", input.weddingId).order("full_name")
      : Promise.resolve({ data: [] as { id: string; full_name: string }[] }),
    input.canSeat
      ? supabase.from("seating_assignments").select("guest_id, table_id")
      : Promise.resolve({ data: [] as { guest_id: string; table_id: string }[] }),
    input.canSeat
      ? supabase.from("seating_tables").select("id, name").eq("wedding_id", input.weddingId).order("sort_order")
      : Promise.resolve({ data: [] as { id: string; name: string }[] }),
    supabase.from("documents").select("id, file_name").eq("wedding_id", input.weddingId).order("created_at", { ascending: false }).limit(1),
    supabase.from("messages").select("vendor_user_id, body").eq("wedding_id", input.weddingId).order("created_at", { ascending: false }).limit(1),
    supabase.rpc("wedding_directory", { p_wedding_id: input.weddingId }),
    supabase.from("wedding_songs").select("id, title, moment").eq("wedding_id", input.weddingId).order("title").limit(24),
  ]);
  const people = directory.data ?? [];
  const vendorName = new Map(people.map((person) => [person.user_id, person.business_name || person.full_name || "Prestataire"]));
  let reply: HomeQuick["reply"] = null;
  if (input.role === "vendor") {
    reply = { vendorUserId: input.userId, name: "les mariés" };
  } else {
    const latest = message.data?.[0]?.vendor_user_id;
    const fallback = people.find((person) => person.member_role === "vendor")?.user_id;
    const vendorUserId = latest || fallback;
    if (vendorUserId) reply = { vendorUserId, name: vendorName.get(vendorUserId) || "le prestataire" };
  }
  const seatedIds = new Set((seated.data ?? []).map((row) => row.guest_id));
  const unseated = (guests.data ?? []).find((guest) => !seatedIds.has(guest.id));
  const openShot = shots.data?.[0];
  const file = documents.data?.[0];
  return {
    nextMoment: nextMoment(
      (slots.data ?? []).map((slot) => ({ title: slot.title, startsAt: slot.starts_at })),
      parisClockMinutes(),
    ),
    reply,
    shot: openShot ? { id: openShot.id, title: openShot.title } : null,
    guest: input.canSeat && unseated ? { id: unseated.id, name: unseated.full_name } : null,
    tables: (tables.data ?? []).map((table) => ({ id: table.id, name: table.name })),
    document: file ? { id: file.id, name: file.file_name } : null,
    canAddGuest: input.canAddGuest,
    canSeat: input.canSeat,
    canToggleShot: input.canToggleShot,
    familyGuests: (guests.data ?? []).slice(0, 12).map((guest) => ({ id: guest.id, name: guest.full_name })),
    songs: (songs.data ?? []).map((song) => ({ id: song.id, title: song.title, moment: song.moment })),
    canInvite: input.role === "couple",
    canAsk: Boolean(input.canAsk),
  };
}
