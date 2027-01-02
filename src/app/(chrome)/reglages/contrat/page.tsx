import { redirect } from "next/navigation";
import { ContractTemplateForm } from "@/components/wedding/contract-template-form";
import { createClient } from "@/lib/supabase/server";
import { requireSession } from "@/server/session";

export default async function ContractTemplatePage() {
  const session = await requireSession();
  if (!session.vendor) redirect("/espace");
  const supabase = await createClient();
  const { data } = await supabase.from("vendor_contract_templates").select("title, body").eq("vendor_id", session.vendor.id).maybeSingle();
  return (
    <div className="mx-auto grid w-full max-w-3xl gap-4 px-5 py-8">
      <h1 className="text-3xl font-semibold tracking-tight">Modèle de contrat</h1>
      <p className="text-sm text-muted">Les champs fusionnés sont remplis automatiquement quand le couple accepte un devis. Vous pourrez encore modifier le contrat avant l&apos;envoi.</p>
      <ContractTemplateForm title={data?.title ?? ""} body={data?.body ?? ""} />
    </div>
  );
}
