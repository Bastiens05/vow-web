import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { StudioShell } from "@/components/studio/studio-shell";
import { Card } from "@/components/ui/card";
import { factsFromJson } from "@/lib/domain/profile";
import { formatLongDate, weddingTitle } from "@/lib/domain/format";
import { vendorSpaceTitle } from "@/lib/domain/vendor-space";
import { createClient } from "@/lib/supabase/server";
import { listMyWeddings } from "@/server/data";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "Fleurs" };

export default async function FleursPage() {
  const session = await requireSession();
  if (session.profile.role !== "vendor") redirect("/espace");
  if (session.vendor?.category !== "florist") redirect("/espace");
  const weddings = (await listMyWeddings(session.userId)).filter((wedding) => !wedding.is_demo);
  const supabase = await createClient();
  const slices = await Promise.all(
    weddings.map(async (wedding) => {
      const { data } = await supabase.rpc("my_profile_slice", { p_wedding: wedding.id });
      return [wedding.id, factsFromJson(data)] as const;
    }),
  );
  const factsByWedding = new Map(slices);

  return (
    <StudioShell
      eyebrow={vendorSpaceTitle("florist")}
      title="Fleurs"
      description="Choix floraux et compositions de chaque mariage. Cette page est distincte des devis."
    >
      {weddings.length === 0 ? (
        <Card>
          <h2 className="text-xl font-semibold tracking-tight">Aucun mariage pour l&apos;instant</h2>
          <p className="mt-2 text-sm leading-6 text-muted">
            Quand un mariage est ouvert, le bouquet, la palette et les compositions apparaissent ici.
          </p>
        </Card>
      ) : (
        <ul className="grid gap-3">
          {weddings.map((wedding) => {
            const facts = factsByWedding.get(wedding.id) ?? {};
            const bouquet = facts.bouquet?.trim() ?? "";
            const palette = facts.color_palette?.trim() ?? "";
            return (
              <li key={wedding.id}>
                <Link href={`/mariage/${wedding.id}/pratique`} className="block">
                  <Card>
                    <p className="text-sm text-muted">{formatLongDate(wedding.wedding_date)}</p>
                    <h2 className="mt-1 text-xl font-semibold tracking-tight">
                      {weddingTitle(wedding.partner_one_name, wedding.partner_two_name)}
                    </h2>
                    <p className="mt-2 text-sm leading-6 text-muted">
                      {bouquet ? `Bouquet : ${bouquet}` : "Bouquet à préciser."}
                    </p>
                    <p className="mt-1 text-sm leading-6 text-muted">
                      {palette ? `Palette : ${palette}` : "Palette et compositions à préciser."}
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
