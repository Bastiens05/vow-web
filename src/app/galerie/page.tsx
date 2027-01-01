import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState, PageHeader } from "@/components/ui/page-header";
import { canDeliver } from "@/lib/domain/trades";
import { formatLongDate, weddingTitle } from "@/lib/domain/format";
import { vendorSpaceTitle } from "@/lib/domain/vendor-space";
import { isVendorCategory } from "@/lib/domain/categories";
import { listMyWeddings } from "@/server/data";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "Galerie" };

export default async function VendorGalleryHubPage() {
  const session = await requireSession();
  if (session.profile.role !== "vendor") redirect("/espace");
  const category = session.vendor?.category && isVendorCategory(session.vendor.category) ? session.vendor.category : null;
  if (!canDeliver("vendor", category)) redirect("/espace");
  const weddings = (await listMyWeddings(session.userId)).filter((wedding) => !wedding.is_demo);

  return (
    <div className="mq-livraisons">
      <div className="wrap galerie-wrap">
      <PageHeader
        eyebrow={vendorSpaceTitle(category)}
        title="Galeries"
        description="Publiez le travail terminé directement aux mariés. Les fichiers restent en haute définition, et le téléchargement se fait en un clic depuis leur espace."
      />
      <Card className="mb-4">
        <h2 className="text-xl font-semibold tracking-tight">Livraison aux clients</h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          Cette galerie remplace les outils de livraison utilisés pour envoyer les photos et les films. La galerie privée des mariés reste distincte d&apos;une publication publique.
        </p>
      </Card>
      <Card className="mb-4">
        <h2 className="text-xl font-semibold tracking-tight">Publication publique</h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          Une publication publique est un autre geste. L&apos;accord des mariés ne couvre pas les invités reconnaissables. Un enfant demande l&apos;accord écrit de ses parents. Rien n&apos;est publié ici sans votre validation.
        </p>
      </Card>
      {weddings.length === 0 ? (
        <EmptyState title="Aucun mariage pour publier">
          <p>Créez un mariage, puis publiez le travail terminé dans l&apos;espace des mariés.</p>
          <div className="mt-4">
            <ButtonLink href="/espace/mariages/nouveau">Créer un mariage</ButtonLink>
          </div>
        </EmptyState>
      ) : (
        <ul className="grid gap-3">
          {weddings.map((wedding) => (
            <li key={wedding.id}>
              <Link href={`/mariage/${wedding.id}/galerie`} className="block">
                <Card>
                  <h2 className="text-xl font-semibold tracking-tight">
                    {weddingTitle(wedding.partner_one_name, wedding.partner_two_name)}
                  </h2>
                  <p className="mt-2 text-sm text-muted">
                    {formatLongDate(wedding.wedding_date)} · Publier et suivre la livraison
                  </p>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      )}
      </div>
    </div>
  );
}
