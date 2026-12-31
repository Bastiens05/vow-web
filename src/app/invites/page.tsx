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

export const metadata: Metadata = { title: "Invités" };

export default async function InvitesPage() {
  const session = await requireSession();
  if (session.profile.role !== "vendor") redirect("/espace");
  if (session.vendor?.category !== "caterer") redirect("/espace");
  const weddings = (await listMyWeddings(session.userId)).filter((wedding) => !wedding.is_demo);
  const supabase = await createClient();
  const ids = weddings.map((wedding) => wedding.id);
  const { data: guests } = ids.length
    ? await supabase.from("guests").select("wedding_id, full_name, dietary").in("wedding_id", ids)
    : { data: [] };
  const byWedding = new Map<string, { count: number; diets: string[] }>();
  for (const guest of guests ?? []) {
    const current = byWedding.get(guest.wedding_id) ?? { count: 0, diets: [] };
    current.count += 1;
    const diet = guest.dietary.trim();
    if (diet) current.diets.push(`${guest.full_name} : ${diet}`);
    byWedding.set(guest.wedding_id, current);
  }

  return (
    <StudioShell
      eyebrow={vendorSpaceTitle("caterer")}
      title="Invités"
      description="Nombre d'invités et régimes de chaque mariage. Cette page est distincte des devis."
    >
      {weddings.length === 0 ? (
        <Card>
          <h2 className="text-xl font-semibold tracking-tight">Aucun mariage pour l&apos;instant</h2>
          <p className="mt-2 text-sm leading-6 text-muted">
            Quand un mariage est ouvert, le nombre d&apos;invités et les régimes apparaissent ici.
          </p>
        </Card>
      ) : (
        <ul className="grid gap-3">
          {weddings.map((wedding) => {
            const sheet = byWedding.get(wedding.id);
            const count = sheet?.count ?? 0;
            return (
              <li key={wedding.id}>
                <Link href={`/mariage/${wedding.id}/pratique`} className="block">
                  <Card>
                    <p className="text-sm text-muted">{formatLongDate(wedding.wedding_date)}</p>
                    <h2 className="mt-1 text-xl font-semibold tracking-tight">
                      {weddingTitle(wedding.partner_one_name, wedding.partner_two_name)}
                    </h2>
                    <p className="mt-2 text-sm leading-6 text-muted">
                      {count === 0 ? "Aucun invité noté pour l'instant." : count === 1 ? "1 invité" : `${count} invités`}
                    </p>
                    {sheet && sheet.diets.length > 0 ? (
                      <ul className="mt-2 grid gap-1 text-sm leading-6">
                        {sheet.diets.map((diet) => (
                          <li key={diet}>{diet}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-2 text-sm leading-6 text-muted">Aucun régime noté.</p>
                    )}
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
