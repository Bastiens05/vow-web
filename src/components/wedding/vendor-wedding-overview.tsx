import Link from "next/link";
import { formatEuros } from "@/lib/domain/money";
import type { WeddingOverview } from "@/server/vendor-desk";

export function VendorWeddingOverview({
  weddingId,
  overview,
  publicationLabel = "Autorisation de publication des photos",
  showPublication = true,
}: {
  weddingId: string;
  overview: WeddingOverview;
  publicationLabel?: string;
  showPublication?: boolean;
}) {
  const progress = overview.totalCents > 0 ? Math.min(100, Math.round((overview.paidCents / overview.totalCents) * 100)) : 0;
  return (
    <>
      <div className="mqv-overview">
        <section className="mqv-block">
          <h2>Paiements</h2>
          <div className="mqv-pay">
            <p>
              <small>Acompte</small>
              <strong>{formatEuros(overview.depositCents)}</strong>
              <small>{overview.depositPaid ? "Payé" : "En attente"}</small>
            </p>
            <p>
              <small>Reste</small>
              <strong>{formatEuros(overview.remainingCents)}</strong>
              <small>{overview.totalCents === 0 ? "Aucun solde" : overview.remainingCents > 0 ? "À régler" : "Réglé"}</small>
            </p>
          </div>
          <div className="mqv-bar" aria-hidden="true">
            <span style={{ width: `${progress}%` }} />
          </div>
          {overview.invoiceLabel ? (
            <Link className="mqv-invoice" href={overview.invoiceHref}>
              {overview.invoiceLabel}
            </Link>
          ) : (
            <Link className="mqv-invoice" href={`/mariage/${weddingId}/devis`}>
              Ouvrir les devis et factures
            </Link>
          )}
          {overview.balanceNote ? <p className="mqv-pay-note">{overview.balanceNote}</p> : null}
        </section>

        <section className="mqv-block">
          <h2>Prochaines étapes</h2>
          <ul className="mqv-check">
            {overview.steps.map((step) => (
              <li key={step.label} className={step.done ? "is-done" : undefined}>
                <i aria-hidden="true" />
                <Link href={step.href}>{step.label}</Link>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="mqv-block mqv-docs">
        <h2>Documents demandés au couple</h2>
        {showPublication ? (
        <div className="mqv-doc mqv-doc-auth">
          <span>
            <Link href={`/mariage/${weddingId}/autorisations`}>{publicationLabel}</Link>
            <small className="mqv-choices">
              {overview.photoChoices.map((choice) => (
                <span key={choice.name}>
                  {choice.name} : {choice.status}
                </span>
              ))}
            </small>
          </span>
          <em>
            <Link href={`/mariage/${weddingId}/autorisations`}>Voir les choix</Link>
          </em>
        </div>
        ) : null}
        {overview.docs.length === 0 ? (
          <div className="mqv-doc">
            <span>Aucun document demandé pour le moment</span>
            <em>
              <Link href={`/mariage/${weddingId}/documents`}>Documents</Link>
            </em>
          </div>
        ) : (
          overview.docs.map((doc) => (
            <div key={doc.label} className="mqv-doc">
              <span>
                <Link href={doc.href}>{doc.label}</Link>
              </span>
              <em>{doc.status}</em>
            </div>
          ))
        )}
      </section>
    </>
  );
}
