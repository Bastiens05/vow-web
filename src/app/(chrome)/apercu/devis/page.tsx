import Link from "next/link";
import { redirect } from "next/navigation";
import { sampleQuoteFor } from "@/lib/domain/quote-preview";
import { sellerIdentityLine } from "@/lib/domain/document-settings";
import { loadDocumentSettings } from "@/server/document-settings";
import { requireSession } from "@/server/session";

export default async function QuotePreviewPage() {
  const session = await requireSession();
  if (!session.vendor) redirect("/espace");
  const settings = await loadDocumentSettings(session.vendor.id);
  const SAMPLE_QUOTE = sampleQuoteFor(session.vendor.category);
  const brand = session.vendor.business_name || "Votre studio";
  const seller = sellerIdentityLine(session.profile.full_name || brand, brand, settings.showEi);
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
        <p>{SAMPLE_QUOTE.vat}</p>
        {settings.mediator ? <p>Médiateur : {settings.mediator}</p> : null}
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
