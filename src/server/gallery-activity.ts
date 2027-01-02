import { createClient } from "@/lib/supabase/server";
import { serviceClient } from "@/server/service";

export async function recordGalleryActivity(input: {
  weddingId: string;
  kind: "open" | "view" | "download";
  actor: string;
  photoId?: string | null;
}) {
  const supabase = serviceClient() ?? (await createClient());
  await supabase.from("gallery_activity" as never).insert({
    wedding_id: input.weddingId,
    kind: input.kind,
    actor: input.actor.slice(0, 120),
    photo_id: input.photoId ?? null,
  } as never);
}

export async function galleryActivityCounts(weddingId: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("gallery_activity" as never).select("kind").eq("wedding_id", weddingId);
  const rows = (data ?? []) as { kind: string }[];
  return {
    opens: rows.filter((row) => row.kind === "open").length,
    views: rows.filter((row) => row.kind === "view").length,
    downloads: rows.filter((row) => row.kind === "download").length,
  };
}

export async function loadAlbumSettings(weddingId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("gallery_settings" as never)
    .select("album_favorite_limit, album_selection_validated_at, album_selection_validated_by")
    .eq("wedding_id", weddingId)
    .maybeSingle();
  const row = data as {
    album_favorite_limit?: number;
    album_selection_validated_at?: string | null;
    album_selection_validated_by?: string | null;
  } | null;
  return {
    limit: row?.album_favorite_limit ?? 60,
    validatedAt: row?.album_selection_validated_at ?? null,
    validatedBy: row?.album_selection_validated_by ?? null,
  };
}
