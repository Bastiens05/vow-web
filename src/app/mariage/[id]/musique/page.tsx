import type { Metadata } from "next";
import { Card } from "@/components/ui/card";
import { MusicList } from "@/components/wedding/music-list";
import { canSeeMusicPlaylist, canSeeSheet } from "@/lib/domain/trades";
import { listWeddingSongs } from "@/server/actions/music";
import { createClient } from "@/lib/supabase/server";
import { getWeddingSpace } from "@/server/data";

export const metadata: Metadata = { title: "Musique" };

export default async function MusicPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const space = await getWeddingSpace(id);
  const viewRole = space.actingAsCouple ? "couple" : space.role;
  const category = space.actingAsCouple ? null : (space.session.vendor?.category ?? null);
  const couple = viewRole === "couple";
  const playlist = canSeeMusicPlaylist(viewRole, category) || couple;
  const note = canSeeSheet(viewRole, category, "music") || couple;
  if (!playlist && !note) {
    return (
      <Card>
        <h1 className="font-serif text-4xl font-normal tracking-tight text-ink">Musique</h1>
        <p className="mt-2 text-sm text-muted">La liste reste chez les mariés et le DJ.</p>
      </Card>
    );
  }
  const supabase = await createClient();
  const [{ data: music }, songs] = await Promise.all([
    note ? supabase.from("wedding_music").select("notes").eq("wedding_id", id).maybeSingle() : Promise.resolve({ data: null }),
    playlist ? listWeddingSongs(id) : Promise.resolve({ songs: [], pending: false }),
  ]);
  return (
    <div className="grid min-w-0 gap-4">
      <header>
        <h1 className="font-serif text-4xl font-normal tracking-tight text-ink sm:text-5xl">Musique</h1>
        <p className="mt-1 text-sm text-muted">Les morceaux du jour, par moment.</p>
      </header>
      <MusicList
        weddingId={id}
        songs={songs.songs}
        canEdit={couple}
        canMove={playlist}
        pending={songs.pending}
        notes={music?.notes ?? ""}
        showHeading={false}
      />
    </div>
  );
}
