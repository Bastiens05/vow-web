import Image from "next/image";
import { MqBack } from "@/components/studio/mq-back";
import { ScoutNotesForm } from "@/components/wedding/scout-notes-form";
import { createClient } from "@/lib/supabase/server";
import { getWeddingSpace } from "@/server/data";

export default async function ReperagePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const space = await getWeddingSpace(id);
  const supabase = await createClient();
  const { data } = await supabase.from("venue_scout_notes" as never).select("notes, light_morning, light_golden").eq("wedding_id", id).maybeSingle();
  const row = (data ?? {}) as { notes?: string; light_morning?: string; light_golden?: string };
  return (
    <div className="mq-saison">
      <div className="wrap">
        <header className="top">
          <MqBack href={`/mariage/${id}`} label="Mariage" />
        </header>
        <div className="heading">
          <div>
            <h1>Repérage</h1>
            <p>{space.wedding.venue_name || "Lieu à préciser"}</p>
          </div>
        </div>
        <div className="venue-photos">
          <Image src="/mockup/reception.jpg" alt="Lieu de réception" width={640} height={420} sizes="(max-width: 800px) 100vw, 33vw" quality={60} />
          <Image src="/mockup/jardin.jpg" alt="Jardin" width={640} height={420} sizes="(max-width: 800px) 100vw, 33vw" quality={60} />
          <Image src="/mockup/ceremonie.jpg" alt="Cérémonie" width={640} height={420} sizes="(max-width: 800px) 100vw, 33vw" quality={60} />
        </div>
        <ScoutNotesForm
          weddingId={id}
          notes={row.notes ?? ""}
          lightMorning={row.light_morning ?? ""}
          lightGolden={row.light_golden ?? ""}
        />
      </div>
    </div>
  );
}
