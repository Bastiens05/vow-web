import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { VendorVaultBoard } from "@/components/account/vendor-vault-board";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { vendorSpaceTitle } from "@/lib/domain/vendor-space";
import { isVendorVaultCategory } from "@/lib/domain/vendor-vault";
import { createClient } from "@/lib/supabase/server";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "Coffre-fort" };

export default async function VendorVaultPage() {
  const session = await requireSession();
  if (session.profile.role !== "vendor" || !session.vendor || session.vendor.user_id !== session.userId) redirect("/espace");
  const supabase = await createClient();
  const { data: vaultFiles } = await supabase
    .from("vendor_vault_files")
    .select("id, title, category, file_name, expires_on, alert_days, auto_share")
    .eq("vendor_id", session.vendor.id)
    .order("created_at", { ascending: false });
  return (
    <div className="mx-auto w-full max-w-lg space-y-4 px-5 py-8 lg:max-w-3xl">
      <PageHeader
        eyebrow={vendorSpaceTitle(session.vendor.category)}
        title="Coffre-fort"
        description="Les pièces que vous fournissez souvent. Vous les partagez ensuite, mariage par mariage."
      />
      <Card>
        <h2 className="text-xl font-semibold tracking-tight">Comptes confiés à l&apos;agent</h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          Le coffre garde vos pièces. Les comptes mail, banque, tickets et URSSAF se préparent à part, sans stocker de mot de passe.
        </p>
        <p className="mt-3 text-sm">
          <Link href="/agent/comptes" className="underline">
            Ouvrir les comptes confiés
          </Link>
        </p>
      </Card>
      <Card>
        <VendorVaultBoard
          userId={session.userId}
          today={new Date().toISOString().slice(0, 10)}
          files={(vaultFiles ?? []).flatMap((file) =>
            isVendorVaultCategory(file.category)
              ? [
                  {
                    id: file.id,
                    title: file.title,
                    category: file.category,
                    fileName: file.file_name,
                    expiresOn: file.expires_on,
                    alertDays: file.alert_days,
                    autoShare: file.auto_share,
                  },
                ]
              : [],
          )}
        />
      </Card>
    </div>
  );
}
