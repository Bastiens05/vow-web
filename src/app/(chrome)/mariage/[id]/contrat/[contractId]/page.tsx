import Link from "next/link";
import { notFound } from "next/navigation";
import { ContractEditor } from "@/components/wedding/contract-editor";
import { ContractSignForm } from "@/components/wedding/contract-sign-form";
import { contractStatusLabel, contractVisibleToCouple } from "@/lib/domain/contract-sign";
import { fillWithdrawalPlaceholders, withContractRights } from "@/lib/domain/quote-legal";
import { publicPostalAddress } from "@/server/legal-address";
import { createClient } from "@/lib/supabase/server";
import { serviceClient } from "@/server/service";
import { getWeddingSpace } from "@/server/data";
import { prepareDepositAfterSignature, sendContract } from "@/server/actions/quote-cycle";
import { stripeEnabled } from "@/server/stripe";

export default async function ContractPage({ params }: { params: Promise<{ id: string; contractId: string }> }) {
  const { id, contractId } = await params;
  const space = await getWeddingSpace(id);
  const couple = space.role === "couple" || space.actingAsCouple;
  const supabase = await createClient();
  const { data: contract } = await supabase.from("wedding_contracts").select("*").eq("id", contractId).maybeSingle();
  if (!contract || contract.wedding_id !== id) notFound();
  if (couple && !contractVisibleToCouple(contract.status)) notFound();
  const { data: signers } = await supabase.from("contract_signers").select("*").eq("contract_id", contractId);
  const mine = (signers ?? []).find((signer) => signer.user_id === space.session.userId);
  const reader = serviceClient() ?? supabase;
  const [{ data: vendor }, { data: identity }] = await Promise.all([
    reader.from("vendor_profiles").select("business_name, city, contact_email, category").eq("id", contract.vendor_id).maybeSingle(),
    reader.from("vendor_billing_identity").select("legal_address").eq("vendor_id", contract.vendor_id).maybeSingle(),
  ]);
  const body = fillWithdrawalPlaceholders(withContractRights(contract.body, vendor?.category === "photographer"), {
    name: vendor?.business_name,
    address: publicPostalAddress(identity?.legal_address || vendor?.city || ""),
    email: vendor?.contact_email,
  });
  return (
    <div className="mx-auto grid w-full max-w-3xl gap-4">
      <header>
        <h2 className="text-3xl font-semibold tracking-tight">{contract.title}</h2>
        <p className="mt-2 text-sm text-muted">{contractStatusLabel(contract.status, couple ? "couple" : "vendor")}</p>
      </header>
      {!couple && contract.status === "draft" ? (
        <ContractEditor contractId={contract.id} title={contract.title} body={body} />
      ) : (
        <pre className="whitespace-pre-wrap rounded-3xl border border-line bg-paper p-6 text-sm leading-6">{body}</pre>
      )}
      <p className="text-sm">
        <a className="underline" href={`/api/contracts/${contract.id}/pdf`}>
          Télécharger le contrat
        </a>
        {" · "}
        <a className="underline" href={`/api/contracts/${contract.id}/retractation`}>
          Formulaire de rétractation
        </a>
        {contract.status === "signed" ? (
          <>
            {" · "}
            <a className="underline" href={`/api/contracts/${contract.id}/preuve`}>
              Dossier de preuve
            </a>
          </>
        ) : null}
      </p>
      <ul className="grid gap-1 text-sm">
        {(signers ?? []).map((signer) => (
          <li key={signer.id}>
            {signer.role === "vendor" ? "Prestataire" : "Marié"} · {signer.status === "signed" ? `Signé par ${signer.signer_name}` : "En attente"}
          </li>
        ))}
      </ul>
      {!couple && contract.status === "draft" ? (
        <form action={sendContract}>
          <input type="hidden" name="id" value={contract.id} />
          <button className="underline" type="submit">
            Envoyer le contrat au couple
          </button>
        </form>
      ) : null}
      {mine && mine.status !== "signed" && (contract.status === "sent" || contract.status === "partial") ? <ContractSignForm contractId={contract.id} /> : null}
      {!couple && contract.status === "signed" ? (
        <section className="rounded-3xl border border-line bg-paper p-6">
          <h3 className="text-lg font-semibold">Acompte</h3>
          <p className="mt-2 text-sm text-muted">
            {stripeEnabled()
              ? "Le paiement en ligne peut être proposé au couple."
              : "Le lien de paiement est préparé. Le paiement en ligne reste fermé tant que Stripe n'est pas activé."}
          </p>
          <form action={prepareDepositAfterSignature} className="mt-3">
            <input type="hidden" name="id" value={contract.id} />
            <button className="underline" type="submit">
              Préparer l&apos;acompte et la facture d&apos;acompte
            </button>
          </form>
          {contract.payment_link ? <p className="mt-2 text-sm">Lien préparé : {contract.payment_link}</p> : null}
        </section>
      ) : null}
      <Link className="text-sm underline" href={couple ? `/mariage/${id}/documents` : `/mariage/${id}/devis`}>
        Retour
      </Link>
    </div>
  );
}
