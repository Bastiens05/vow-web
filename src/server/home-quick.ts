import { nextMoment } from "@/lib/domain/home-apps";
import { nextPreparation } from "@/lib/domain/retro";
import { todayIso } from "@/lib/domain/format";
import { receivedReply } from "@/lib/domain/reply";
import { parisClockMinutes } from "@/lib/domain/day";
import { createClient } from "@/lib/supabase/server";

export type HomeQuick = {
  nextMoment: { title: string; time: string; kind?: "preparation" | "day" } | null;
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
  weddingDate?: string | null;
  daysUntil?: number | null;
}): Promise<HomeQuick> {
  const supabase = await createClient();
  const [slots, shots, guests, seated, tables, documents, message, directory, songs, tasks] = await Promise.all([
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
    supabase.from("messages").select("vendor_user_id, author_id").eq("wedding_id", input.weddingId).order("created_at", { ascending: false }).limit(40),
    supabase.rpc("wedding_directory", { p_wedding_id: input.weddingId }),
    supabase.from("wedding_songs").select("id, title, moment").eq("wedding_id", input.weddingId).order("title").limit(24),
    input.role === "couple" && typeof input.daysUntil === "number" && input.daysUntil > 0
      ? supabase
          .from("wedding_tasks")
          .select("title, due_on")
          .eq("wedding_id", input.weddingId)
          .eq("done", false)
          .eq("removed", false)
          .order("due_on", { ascending: true })
      : Promise.resolve({ data: [] as { title: string; due_on: string }[] }),
  ]);
  const people = directory.data ?? [];
  const vendorName = new Map(people.map((person) => [person.user_id, person.business_name || person.full_name || "Prestataire"]));
  const reply = receivedReply({
    role: input.role,
    userId: input.userId,
    messages: (message.data ?? []).map((row) => ({ authorId: row.author_id, vendorUserId: row.vendor_user_id })),
    vendorName: (vendorUserId) => vendorName.get(vendorUserId) || "le prestataire",
  });
  const seatedIds = new Set((seated.data ?? []).map((row) => row.guest_id));
  const unseated = (guests.data ?? []).find((guest) => !seatedIds.has(guest.id));
  const openShot = shots.data?.[0];
  const file = documents.data?.[0];
  return {
    nextMoment: nextMoment(
      (slots.data ?? []).map((slot) => ({ title: slot.title, startsAt: slot.starts_at })),
      parisClockMinutes(),
      {
        daysUntil: input.daysUntil,
        weddingDate: input.weddingDate,
        preparation: nextPreparation(
          (tasks.data ?? []).map((task) => ({ title: task.title, dueOn: task.due_on, done: false })),
          todayIso(),
        ),
      },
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
