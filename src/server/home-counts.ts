import { concernedDietCount } from "@/lib/domain/diets";
import type { HomeCounts } from "@/lib/domain/home-apps";
import { knownPlaces, placeLine } from "@/lib/domain/known-places";
import { createClient } from "@/lib/supabase/server";

const empty: HomeCounts = {
  guests: 0,
  tables: 0,
  diets: 0,
  budgetCents: 0,
  tasks: 0,
  steps: 0,
  songs: 0,
  places: 0,
  documents: 0,
  questions: 0,
  shots: 0,
  beauty: 0,
  unread: 0,
  vendors: 0,
};

export async function loadHomeCounts(weddingId: string, userId: string): Promise<HomeCounts> {
  const supabase = await createClient();
  const [guests, tables, diets, budget, posts, lines, tasks, steps, songs, places, stops, practical, documents, questions, shots, beauty, messages, vendors, wedding] =
    await Promise.all([
      supabase.from("guests").select("id", { count: "exact", head: true }).eq("wedding_id", weddingId),
      supabase.from("seating_tables").select("id", { count: "exact", head: true }).eq("wedding_id", weddingId),
      supabase.from("guest_diets").select("diet, allergens").eq("wedding_id", weddingId),
      supabase.from("wedding_budgets").select("total_cents").eq("wedding_id", weddingId).maybeSingle(),
      supabase.from("budget_posts").select("planned_cents").eq("wedding_id", weddingId),
      supabase.from("budget_lines").select("amount_cents").eq("wedding_id", weddingId),
      supabase.from("wedding_tasks").select("id", { count: "exact", head: true }).eq("wedding_id", weddingId).eq("removed", false),
      supabase.from("timeline_slots").select("id", { count: "exact", head: true }).eq("wedding_id", weddingId),
      supabase.from("wedding_songs").select("id", { count: "exact", head: true }).eq("wedding_id", weddingId),
      supabase.from("wedding_places").select("label").eq("wedding_id", weddingId),
      supabase.from("wedding_stops").select("label, address").eq("wedding_id", weddingId),
      supabase.from("wedding_practical").select("ceremony_address, reception_address").eq("wedding_id", weddingId).maybeSingle(),
      supabase.from("documents").select("id", { count: "exact", head: true }).eq("wedding_id", weddingId),
      supabase.from("questionnaires").select("id, questionnaire_items(id)").eq("wedding_id", weddingId),
      supabase.from("shot_items").select("id", { count: "exact", head: true }).eq("wedding_id", weddingId),
      supabase.from("beauty_slots").select("id", { count: "exact", head: true }).eq("wedding_id", weddingId),
      supabase.from("messages").select("id, author_id").eq("wedding_id", weddingId),
      supabase.from("wedding_members").select("user_id", { count: "exact", head: true }).eq("wedding_id", weddingId).eq("member_role", "vendor"),
      supabase.from("weddings").select("venue_name, venue_city").eq("id", weddingId).maybeSingle(),
    ]);

  const dietCount = diets.error ? 0 : concernedDietCount(diets.data ?? []);
  const planned = (posts.data ?? []).reduce((sum, row) => sum + row.planned_cents, 0);
  const lined = (lines.data ?? []).reduce((sum, row) => sum + row.amount_cents, 0);
  const budgetCents = budget.data?.total_cents || planned || lined || 0;
  const placeNames = knownPlaces({
    venueName: wedding.data?.venue_name,
    venueCity: wedding.data?.venue_city,
    ceremony: practical.data?.ceremony_address,
    reception: practical.data?.reception_address,
    stops: stops.data ?? [],
    stored: places.error ? [] : (places.data ?? []),
  });
  const questionCount = (questions.data ?? []).reduce((sum, row) => sum + (row.questionnaire_items?.length ?? 0), 0);
  const foreign = (messages.data ?? []).filter((message) => message.author_id !== userId);
  let unread = 0;
  if (foreign.length > 0) {
    const reads = await supabase.from("message_reads").select("message_id").eq("user_id", userId).in("message_id", foreign.map((message) => message.id));
    if (!reads.error) {
      const seen = new Set((reads.data ?? []).map((row) => row.message_id));
      unread = foreign.filter((message) => !seen.has(message.id)).length;
    }
  }

  return {
    ...empty,
    guests: guests.count ?? 0,
    tables: tables.count ?? 0,
    diets: dietCount,
    budgetCents,
    tasks: tasks.count ?? 0,
    steps: steps.count ?? 0,
    songs: songs.count ?? 0,
    places: placeNames.length,
    documents: documents.count ?? 0,
    questions: questionCount,
    shots: shots.count ?? 0,
    beauty: beauty.error ? 0 : (beauty.count ?? 0),
    unread,
    vendors: vendors.count ?? 0,
  };
}

export async function loadPlaceLines(
  weddings: readonly { id: string; venue_name: string; venue_city: string }[],
): Promise<Record<string, string | null>> {
  const lines: Record<string, string | null> = {};
  if (weddings.length === 0) return lines;
  const supabase = await createClient();
  const ids = weddings.map((wedding) => wedding.id);
  const [stored, practical, stops] = await Promise.all([
    supabase.from("wedding_places").select("wedding_id, label").in("wedding_id", ids),
    supabase.from("wedding_practical").select("wedding_id, ceremony_address, reception_address").in("wedding_id", ids),
    supabase.from("wedding_stops").select("wedding_id, label, address").in("wedding_id", ids),
  ]);
  for (const wedding of weddings) {
    const names = knownPlaces({
      venueName: wedding.venue_name,
      venueCity: wedding.venue_city,
      ceremony: (practical.data ?? []).find((row) => row.wedding_id === wedding.id)?.ceremony_address,
      reception: (practical.data ?? []).find((row) => row.wedding_id === wedding.id)?.reception_address,
      stops: (stops.data ?? []).filter((row) => row.wedding_id === wedding.id),
      stored: stored.error ? [] : (stored.data ?? []).filter((row) => row.wedding_id === wedding.id),
    });
    lines[wedding.id] = placeLine(names);
  }
  return lines;
}
