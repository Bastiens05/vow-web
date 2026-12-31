import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { StudioShell } from "@/components/studio/studio-shell";
import { Card } from "@/components/ui/card";
import { formatLongDate, weddingTitle } from "@/lib/domain/format";
import { vendorSpaceTitle } from "@/lib/domain/vendor-space";
import { createClient } from "@/lib/supabase/server";
import { listMyWeddings } from "@/server/data";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "Musique" };

export default async function MusiquePage() {
  const session = await requireSession();
  if (session.profile.role !== "vendor") redirect("/espace");
  if (session.vendor?.category !== "dj") redirect("/espace");
  const weddings = (await listMyWeddings(session.userId)).filter((wedding) => !wedding.is_demo);
  const supabase = await createClient();
  const ids = weddings.map((wedding) => wedding.id);
  const { data: musicRows } = ids.length
    ? await supabase.from("wedding_music").select("wedding_id, notes").in("wedding_id", ids)
    : { data: [] };
  const notes = new Map((musicRows ?? []).map((row) => [row.wedding_id, row.notes]));

  return (
    <StudioShell
      eyebrow={vendorSpaceTitle("dj")}
      title="Musique"
      description="Première danse et playlist de chaque mariage. Cette page est distincte des devis."
    >
      {weddings.length === 0 ? (
        <Card>
          <h2 className="text-xl font-semibold tracking-tight">Aucun mariage pour l&apos;instant</h2>
          <p className="mt-2 text-sm leading-6 text-muted">
            Quand un mariage est ouvert, sa première danse et sa playlist apparaissent ici.
          </p>
        </Card>
      ) : (
        <ul className="grid gap-3">
          {weddings.map((wedding) => {
            const note = notes.get(wedding.id)?.trim() ?? "";
            return (
              <li key={wedding.id}>
                <Link href={`/mariage/${wedding.id}/pratique`} className="block">
                  <Card>
                    <p className="text-sm text-muted">{formatLongDate(wedding.wedding_date)}</p>
                    <h2 className="mt-1 text-xl font-semibold tracking-tight">
                      {weddingTitle(wedding.partner_one_name, wedding.partner_two_name)}
                    </h2>
                    <p className="mt-2 text-sm leading-6 text-muted">
                      {note || "Première danse et playlist à préciser."}
                    </p>
                  </Card>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </StudioShell>
  );
}
