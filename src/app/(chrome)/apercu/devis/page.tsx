import Link from "next/link";
import { redirect } from "next/navigation";
import { legalFormLabel, mediatorMention, quoteVatMention, vatNumberLine } from "@/lib/domain/company-profile";
import { SAMPLE_QUOTE } from "@/lib/domain/quote-preview";
import { sellerIdentityLine } from "@/lib/domain/document-settings";
import { documentRegistrationLine } from "@/lib/legal-config";
import { loadDocumentSettings } from "@/server/document-settings";
import { requireSession } from "@/server/session";
import { createClient } from "@/lib/supabase/server";

export default async function QuotePreviewPage() {
  const session = await requireSession();
  if (!session.vendor) redirect("/espace");
  const settings = await loadDocumentSettings(session.vendor.id);
  const supabase = await createClient();
  const { data: identity } = await supabase.from("vendor_billing_identity").select("*").eq("vendor_id", session.vendor.id).maybeSingle();
  const brand = session.vendor.business_name || "Votre studio";
  const seller = sellerIdentityLine(session.profile.full_name || brand, brand, settings.showEi, legalFormLabel(settings.legalForm));
  const vatExempt = identity?.vat_exempt ?? settings.vatFranchise;
  const siret = identity?.siret ?? "";
  const address = identity?.legal_address || session.vendor.city || "";
  return (
    <div className="mx-auto max-w-2xl px-5 py-10" style={{ background: "#f5f1e8", color: "#1f2a22", fontFamily: "var(--font-jost), sans-serif" }}>
      <p>
        <Link href="/reglages?v=documents">Réglages des documents</Link>
      </p>
      <h1>Aperçu du devis</h1>
      <p>Voici la présentation type d&apos;un devis Ringlink, avec des données d&apos;exemple. Vos réglages de documents sont repris ci-dessous.</p>
      <article style={{ border: "1px solid #6b7f62", padding: 24, marginTop: 24, background: "#fff" }}>
        <p style={{ letterSpacing: "0.08em", textTransform: "uppercase", color: "#6b7f62" }}>{brand}</p>
        <h2>Devis {SAMPLE_QUOTE.numberLabel}</h2>
        <p>{seller}</p>
        {address ? <p>{address}</p> : null}
        <p>{documentRegistrationLine(siret)}</p>
        {vatNumberLine(vatExempt, (identity as { vat_number?: string } | null)?.vat_number ?? "") ? (
          <p>{vatNumberLine(vatExempt, (identity as { vat_number?: string } | null)?.vat_number ?? "")}</p>
        ) : null}
        <p>{session.vendor.contact_email || session.profile.email}</p>
        <hr style={{ borderColor: "#6b7f62", margin: "16px 0" }} />
        <p>
          <strong>Client</strong> · {SAMPLE_QUOTE.client}
        </p>
        <p>{SAMPLE_QUOTE.wedding}</p>
        <p>
          {SAMPLE_QUOTE.title} · {SAMPLE_QUOTE.amountLabel}
        </p>
        <p>Acompte de {settings.depositPercent} % à la signature · {SAMPLE_QUOTE.depositLabel}</p>
        <p>Reste à payer · {SAMPLE_QUOTE.restLabel}</p>
        <p>{quoteVatMention(vatExempt)}</p>
        {settings.mediator || settings.mediatorWebsite ? <p>Médiateur : {mediatorMention(settings.mediator, settings.mediatorWebsite)}</p> : null}
        <p>{SAMPLE_QUOTE.validity}</p>
        <p>Bon pour accord — signature électronique</p>
      </article>
      <p style={{ marginTop: 24, display: "flex", gap: 12, flexWrap: "wrap" }}>
        <a className="btn primary" href="/api/quotes/apercu/pdf">
          Télécharger le PDF
        </a>
        <Link className="btn" href="/reglages?v=documents">
          Retour aux réglages
        </Link>
      </p>
    </div>
  );
}
