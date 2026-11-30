import type { HomeCounts } from "@/lib/domain/home-apps";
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
  const [guests, tables, diets, budget, posts, lines, tasks, steps, songs, places, stops, practical, documents, questions, shots, beauty, messages, vendors] =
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
      supabase.from("wedding_places").select("id", { count: "exact", head: true }).eq("wedding_id", weddingId),
      supabase.from("wedding_stops").select("label, address").eq("wedding_id", weddingId),
      supabase.from("wedding_practical").select("ceremony_address, reception_address").eq("wedding_id", weddingId).maybeSingle(),
      supabase.from("documents").select("id", { count: "exact", head: true }).eq("wedding_id", weddingId),
      supabase.from("questionnaires").select("id, questionnaire_items(id)").eq("wedding_id", weddingId),
      supabase.from("shot_items").select("id", { count: "exact", head: true }).eq("wedding_id", weddingId),
      supabase.from("beauty_slots").select("id", { count: "exact", head: true }).eq("wedding_id", weddingId),
      supabase.from("messages").select("id, author_id").eq("wedding_id", weddingId),
      supabase.from("wedding_members").select("user_id", { count: "exact", head: true }).eq("wedding_id", weddingId).eq("member_role", "vendor"),
    ]);

  const dietRows = diets.error ? [] : (diets.data ?? []);
  const dietKinds = new Set(dietRows.filter((row) => row.diet && row.diet !== "none").map((row) => row.diet));
  const dietCount = dietKinds.size || dietRows.filter((row) => (row.allergens?.length ?? 0) > 0).length;
  const planned = (posts.data ?? []).reduce((sum, row) => sum + row.planned_cents, 0);
  const lined = (lines.data ?? []).reduce((sum, row) => sum + row.amount_cents, 0);
  const budgetCents = budget.data?.total_cents || planned || lined || 0;
  const storedPlaces = places.error ? 0 : (places.count ?? 0);
  const writtenPlaces = new Set(
    [practical.data?.ceremony_address, practical.data?.reception_address, ...(stops.data ?? []).map((stop) => stop.address || stop.label)]
      .map((value) => value?.trim().toLowerCase() ?? "")
      .filter((value) => value.length > 0),
  );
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
    places: storedPlaces || writtenPlaces.size,
    documents: documents.count ?? 0,
    questions: questionCount,
    shots: shots.count ?? 0,
    beauty: beauty.error ? 0 : (beauty.count ?? 0),
    unread,
    vendors: vendors.count ?? 0,
  };
}
