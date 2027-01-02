import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { QuoteForm } from "@/components/wedding/ledger-forms";
import { ScrollToQuote } from "@/components/wedding/scroll-to-quote";
import { documentNumber, formatEuros } from "@/lib/domain/money";
import { formatLongDate, weddingTitle } from "@/lib/domain/format";
import { dossierMatchesQuery, dossierSearchHaystack } from "@/lib/domain/dossier-search";
import { contractStatusLabel } from "@/lib/domain/contract-status";
import { createClient } from "@/lib/supabase/server";
import { listMyWeddings } from "@/server/data";
import { requireSession } from "@/server/session";
import { signOut } from "@/server/actions/auth";
import { issueQuoteDocument, markInvoicePaid, remindQuote, setQuoteStatus } from "@/server/actions/ledger";
import { quoteAcceptedForBilling, quoteCanBeSent, quoteDossierSummary, quoteStatusLabel } from "@/lib/domain/quotes";
import { loadDocumentSettings } from "@/server/document-settings";
import { invoiceDueCents, invoiceScheduleDueCents, paidDepositCents, vatExemptMention } from "@/lib/domain/finance";
import {
  photographerFilePaymentSummary,
  vendorPaymentProgress,
  weddingLedgerPaidCents,
  weddingLedgerTotalCents,
} from "@/lib/domain/couple-ledger";

export const metadata: Metadata = { title: "Dossiers" };

function quoteStatusLine(status: string, createdAt: string) {
  const day = formatLongDate(createdAt.slice(0, 10));
  if (status === "sent") return `Envoyé le ${day} · en attente de la signature des mariés`;
  if (status === "draft") return `Brouillon du ${day}`;
  if (status === "accepted" || status === "signed") return "Signé";
  if (status === "declined" || status === "refused") return "Refusé";
  if (status === "expired") return "Expiré";
  if (status === "invoiced") return "Facturé";
  return status;
}

function isAvoir(invoice: { title: string; amount_cents: number }) {
  return invoice.amount_cents < 0 || /avoir/i.test(invoice.title);
}

export default async function DossiersPage({
  searchParams,
}: {
  searchParams: Promise<{ vue?: string; mariage?: string; devis?: string; q?: string; nouveau?: string; fiche?: string; envoi?: string }>;
}) {
  const session = await requireSession();
  if (session.profile.role !== "vendor") redirect("/espace");
  const documentSettings = session.vendor ? await loadDocumentSettings(session.vendor.id) : null;
  const query = await searchParams;
  const weddings = (await listMyWeddings(session.userId)).filter((wedding) => !wedding.is_demo);
  const supabase = await createClient();
  const ids = weddings.map((wedding) => wedding.id);
  const [{ data: quotes }, { data: invoices }, { data: identity }, { data: signatures }] = await Promise.all([
    ids.length ? supabase.from("quotes").select("id, wedding_id, status, amount_cents, title, number, created_at").in("wedding_id", ids) : Promise.resolve({ data: [] }),
    ids.length ? supabase.from("invoices").select("id, wedding_id, quote_id, status, amount_cents, title, number, vat_exempt, created_at").in("wedding_id", ids) : Promise.resolve({ data: [] }),
    session.vendor
      ? supabase.from("vendor_billing_identity").select("siret").eq("vendor_id", session.vendor.id).maybeSingle()
      : Promise.resolve({ data: null }),
    ids.length ? supabase.from("signature_requests").select("wedding_id, status").in("wedding_id", ids) : Promise.resolve({ data: [] }),
  ]);
  const invoiceIds = (invoices ?? []).map((invoice) => invoice.id);
  const { data: payments } = invoiceIds.length
    ? await supabase.from("invoice_payments").select("invoice_id, kind, amount_cents").in("invoice_id", invoiceIds)
    : { data: [] };
  const siretMissing = !(identity?.siret ?? "").replace(/\s/g, "");
  const vatLine = vatExemptMention(session.vendor ? (await loadDocumentSettings(session.vendor.id)).vatMention : "cibs");
  const pendingQuotes = (quotes ?? []).filter((quote) => quote.status === "sent");
  const unpaid = (invoices ?? []).filter((invoice) => invoice.status !== "paid" && !isAvoir(invoice));
  function invoiceDue(invoice: (typeof unpaid)[number]): number {
    return invoiceScheduleDueCents(invoice, invoices ?? [], payments ?? []);
  }
  const todos = [
    ...unpaid.map((invoice) => ({
      href: `/dossiers?mariage=${invoice.wedding_id}`,
      label: `Relancer la facture · ${formatEuros(invoiceDue(invoice))}`,
    })),
    ...pendingQuotes.map((quote) => ({
      href: `/dossiers?mariage=${quote.wedding_id}`,
      label: `Relancer le devis ${quote.title}`,
    })),
  ];
  const needle = (query.q ?? "").trim().toLowerCase();
  const visible = needle
    ? weddings.filter((wedding) =>
        dossierMatchesQuery(
          dossierSearchHaystack({
            partnerOne: wedding.partner_one_name,
            partnerTwo: wedding.partner_two_name,
            partnerOneLast: wedding.partner_one_last_name,
            partnerTwoLast: wedding.partner_two_last_name,
            invoices: (invoices ?? [])
              .filter((invoice) => invoice.wedding_id === wedding.id)
              .map((invoice) => ({
                title: invoice.title,
                number: invoice.number,
                createdAt: invoice.created_at,
                amountCents: invoice.amount_cents,
              })),
          }),
          needle,
        ),
      )
    : weddings;
  const selected = weddings.find((wedding) => wedding.id === query.mariage) ?? null;
  const focus = query.devis || query.nouveau || query.fiche === "1" ? selected : null;
  const vue = query.vue === "archives" ? "archives" : query.vue === "couples" || query.mariage || query.nouveau || needle ? "couples" : "afaire";
  const today = new Date().toISOString().slice(0, 10);
  const archives = visible.filter((wedding) => Boolean(wedding.wedding_date) && wedding.wedding_date! < today);
  const current = visible.filter((wedding) => !wedding.wedding_date || wedding.wedding_date >= today);

  return (
    <div className={`mq-dossiers${focus ? " sheet-open" : ""}`}>
      <div className="wrap">
        <header className="top">
          <Link className="logo" href="/espace">
            RINGLINK
          </Link>
          <div className="top-r">
            <Link className="iconbtn" href="/coffre-fort" aria-label="Coffre">
              <svg viewBox="0 0 24 24">
                <rect x="5" y="11" width="14" height="9" rx="2" />
                <path d="M8 11V8a4 4 0 0 1 8 0v3" />
              </svg>
            </Link>
            <Link className="iconbtn" href="/agent" aria-label="Agent">
              <svg viewBox="0 0 24 24">
                <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" />
              </svg>
            </Link>
            <Link className="iconbtn" href="/alertes" aria-label="Notifications">
              <svg viewBox="0 0 24 24">
                <path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z" />
                <path d="M10 20a2 2 0 0 0 4 0" />
              </svg>
            </Link>
            <form action={signOut} data-allow-readonly="">
              <button className="logout" type="submit">
                Se déconnecter
              </button>
            </form>
          </div>
        </header>
        <Link className="backrow" href="/espace">
          <span className="back" aria-label="Retour à l'accueil">
            <svg viewBox="0 0 24 24">
              <path d="M19 12H5" />
              <path d="M11 6l-6 6 6 6" />
            </svg>
          </span>
          <span className="l">Accueil</span>
        </Link>
        <div className="head">
          <h1>Dossiers</h1>
          <div className="head-r">
            <form className="search" action="/dossiers">
              <input type="hidden" name="vue" value="couples" />
              <svg viewBox="0 0 24 24">
                <circle cx="11" cy="11" r="6.5" />
                <path d="M20 20l-4.2-4.2" />
              </svg>
              <input name="q" defaultValue={query.q ?? ""} placeholder="Rechercher un couple, une facture…" aria-label="Rechercher un couple, une facture" />
            </form>
            <Link className="btn plus" href="/dossiers?nouveau=1">
              <svg viewBox="0 0 24 24">
                <path d="M12 5v14M5 12h14" />
              </svg>
              <span className="lbl">Nouveau</span>
            </Link>
            <Link className="more" href="/reglages?v=documents" aria-label="Plus">
              <svg viewBox="0 0 24 24">
                <circle cx="5" cy="12" r="1.2" />
                <circle cx="12" cy="12" r="1.2" />
                <circle cx="19" cy="12" r="1.2" />
              </svg>
            </Link>
          </div>
        </div>
        <div className="big">
          <b>{todos.length}</b>
          <span>{todos.length > 1 ? "choses à faire" : "chose à faire"}</span>
        </div>
        <Link className="drawer" href="/dossiers?vue=couples">
          Autres chiffres
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 9l6 6 6-6" />
          </svg>
        </Link>
        {siretMissing ? (
          <div className="miss">
            <i />
            <span>
              SIRET manquant ·{" "}
              <Link href="/reglages?v=entreprise&focus=siret">
                <u>Compléter</u>
              </Link>
            </span>
          </div>
        ) : null}
        <div className="tabrow">
          <nav className="tabs">
            <Link className={vue === "afaire" ? "on" : ""} href="/dossiers">
              À faire
            </Link>
            <Link className={vue === "couples" ? "on" : ""} href="/dossiers?vue=couples">
              Couples
            </Link>
            <Link className={vue === "archives" ? "on" : ""} href="/dossiers?vue=archives">
              Archives
            </Link>
          </nav>
        </div>
        {query.nouveau ? (
          <section style={{ marginTop: 24 }}>
            <h2>Nouveau devis</h2>
            <p className="muted">Choisissez un mariage existant. Aucun mariage n&apos;est créé ici.</p>
            {weddings.map((wedding) => (
              <Link key={wedding.id} className="row" href={`/dossiers?mariage=${wedding.id}&nouveau=1`}>
                {weddingTitle(wedding.partner_one_name, wedding.partner_two_name)}
              </Link>
            ))}
          </section>
        ) : null}
        {vue === "afaire" && !query.nouveau ? (
          <div className="todo">
            {todos.length === 0 ? <div className="empty">Tout est à jour</div> : null}
            {todos.map((todo) => (
              <div className="td" key={todo.label}>
                <span className="ic">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    {todo.label.startsWith("Relancer la facture") ? (
                      <>
                        <rect x="4" y="4" width="16" height="16" rx="2" />
                        <path d="M8 9h8M8 13h8M8 17h4" />
                      </>
                    ) : (
                      <>
                        <path d="M6 3h9l4 4v14H6z" />
                        <path d="M9 12h6M9 16h6" />
                      </>
                    )}
                  </svg>
                </span>
                <div className="t">{todo.label}</div>
                <Link className="go primary responsive" href={todo.href}>
                  <span className="md">Préparer une relance</span>
                  <span className="ms">Relancer</span>
                </Link>
              </div>
            ))}
          </div>
        ) : null}
        {vue !== "afaire" || focus || todos.length === 0 ? (
          <div className="couples">
            {needle && visible.length === 0 ? <div className="empty">Aucun dossier ne correspond à cette recherche.</div> : null}
            {(vue === "archives" ? archives : current).map((wedding) => (
              <Link key={wedding.id} className="cp" href={`/dossiers?mariage=${wedding.id}&fiche=1`}>
                <div className="who">
                  <div>
                    <div className="n">{weddingTitle(wedding.partner_one_name, wedding.partner_two_name)}</div>
                    <div className="d">{formatLongDate(wedding.wedding_date)}</div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : null}
        {focus ? (
          <>
            {query.devis ? <ScrollToQuote quoteId={query.devis} /> : null}
            <Link className="dim" href="/dossiers?vue=couples" aria-label="Fermer le dossier" />
            <aside className="panel" aria-label="Dossier du couple">
              <div className="p-top">
                <span>Couple</span>
                <span className="p-tools">
                  <Link className="msg" href={`/mariage/${focus.id}/messages`} aria-label="Messages du couple">
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M21 11.5a8.5 8.5 0 0 1-12.6 7.4L3 20l1.1-5.4A8.5 8.5 0 1 1 21 11.5z" />
                    </svg>
                  </Link>
                  <Link className="x" href="/dossiers?vue=couples" aria-label="Fermer">
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M6 6l12 12M18 6L6 18" />
                    </svg>
                  </Link>
                </span>
              </div>
              <div className="p-who">
                <span className="ph" />
                <div>
                  <h2>{weddingTitle(focus.partner_one_name, focus.partner_two_name)}</h2>
                  <div className="d">{formatLongDate(focus.wedding_date)}</div>
                </div>
              </div>
              {(() => {
                const focusQuotes = (quotes ?? []).filter((quote) => quote.wedding_id === focus.id);
                const focusInvoices = (invoices ?? []).filter((invoice) => invoice.wedding_id === focus.id);
                const focusSignatures = (signatures ?? []).filter((row) => row.wedding_id === focus.id);
                const contractLabel = contractStatusLabel({
                  signed: focusSignatures.filter((row) => row.status === "signed").length,
                  pending: focusSignatures.filter((row) => row.status !== "signed").length,
                });
                const unpaidInvoice = focusInvoices.find((invoice) => invoice.status !== "paid" && !isAvoir(invoice));
                const payable = focusInvoices.filter((invoice) => !isAvoir(invoice));
                const paidCents = weddingLedgerPaidCents(payable, payments ?? []);
                const totalCents = weddingLedgerTotalCents(focusQuotes, payable);
                const paid = vendorPaymentProgress(paidCents, totalCents) === "paid";
                const steps = [
                  { label: "Devis", on: focusQuotes.length > 0 },
                  { label: "Contrat", on: contractLabel === "Signé" },
                  { label: "Acompte", on: focusInvoices.some((invoice) => /acompte/i.test(invoice.title)) },
                  { label: "Facture", on: focusInvoices.length > 0 },
                  { label: "Payé", on: paid },
                ];
                const preview = unpaidInvoice ?? payable[0] ?? null;
                const previewPayments = (payments ?? []).filter((payment) => payment.invoice_id === preview?.id);
                const previewPaid = previewPayments.reduce((sum, payment) => sum + payment.amount_cents, 0);
                const acomptePayment = previewPayments.find((payment) => payment.kind === "acompte");
                const acompteInvoice = preview?.quote_id
                  ? focusInvoices.find((invoice) => invoice.id !== preview.id && invoice.quote_id === preview.quote_id && /acompte/i.test(invoice.title))
                  : undefined;
                const acomptePaid = (payments ?? [])
                  .filter((payment) => payment.invoice_id === acompteInvoice?.id)
                  .reduce((sum, payment) => sum + payment.amount_cents, 0);
                const depositInput = {
                  depositAmountCents: acompteInvoice?.amount_cents ?? 0,
                  depositStatus: acompteInvoice?.status ?? "",
                  depositPaymentsCents: acomptePaid,
                  recordedOnDocumentCents: acomptePayment?.amount_cents ?? 0,
                };
                const depositDeduction = preview ? paidDepositCents(depositInput) : 0;
                const previewDue = preview
                  ? invoiceDueCents({
                      invoiceAmountCents: preview.amount_cents,
                      invoicePaidCents: previewPaid,
                      acompteRecordedOnInvoice: Boolean(acomptePayment),
                      ...depositInput,
                    })
                  : 0;
                return (
                  <>
                    <div className="p-bar">
                      <div className="bar">
                        {steps.map((step) => (
                          <span key={step.label} className={step.on ? "on" : ""} />
                        ))}
                      </div>
                      <div className="lab">
                        {steps.map((step) => (
                          <span key={step.label}>{step.label}</span>
                        ))}
                      </div>
                    </div>
                    <div className="summary">
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" />
                      </svg>
                      <div>
                        {quoteDossierSummary(focusQuotes.map((quote) => quote.status))}
                        <br />
                        {photographerFilePaymentSummary({
                          paidCents,
                          totalCents,
                          hasUnpaidInvoice: Boolean(unpaidInvoice),
                        })}
                      </div>
                    </div>
                    <div className="docs">
                      {focusQuotes.map((quote) => (
                        <div className={query.devis === quote.id ? "doc sel" : "doc"} key={quote.id} id={`devis-${quote.id}`}>
                          <svg viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M6 3h9l4 4v14H6z" />
                            <path d="M9 12h6M9 16h6" />
                          </svg>
                          <span className="nm">
                            Devis {quote.title}
                            <small>
                              {formatEuros(quote.amount_cents)} · {quoteStatusLabel(quote.status)}
                            </small>
                            <small>{quoteStatusLine(quote.status, quote.created_at)}</small>
                            {quote.status === "sent" ? (
                              <form action={remindQuote}>
                                <input type="hidden" name="id" value={quote.id} />
                                <input type="hidden" name="wedding_id" value={focus.id} />
                                <button className="s" type="submit">
                                  Relancer le couple
                                </button>
                              </form>
                            ) : null}
                          </span>
                          <a className="s" href={`/api/quotes/${quote.id}/pdf`}>
                            PDF
                          </a>
                          {quoteCanBeSent(quote.status) ? (
                            <form action={setQuoteStatus}>
                              <input type="hidden" name="id" value={quote.id} />
                              <input type="hidden" name="wedding_id" value={focus.id} />
                              <input type="hidden" name="status" value="sent" />
                              <button className="go primary" type="submit">
                                Envoyer le devis
                              </button>
                            </form>
                          ) : null}
                          {query.envoi && quoteCanBeSent(quote.status) ? (
                            <p className="s" role="alert">
                              {query.envoi === "bloque"
                                ? "Votre essai est terminé. Le devis n'a pas été envoyé. Choisissez une formule pour continuer."
                                : "Le devis n'a pas pu être envoyé. Réessayez, ou écrivez à contact@ringlink.fr."}
                            </p>
                          ) : null}
                          {query.devis === "couple-manquant" && quoteCanBeSent(quote.status) ? (
                            <p className="s">
                              Invitez d&apos;abord le couple. Le devis reste en brouillon tant qu&apos;aucun couple n&apos;est invité.{" "}
                              <Link href={`/mariage/${focus.id}/inviter`}>Inviter le couple</Link>
                            </p>
                          ) : null}
                          {quoteAcceptedForBilling(quote.status) ? (
                            <form action={issueQuoteDocument}>
                              <input type="hidden" name="id" value={quote.id} />
                              <input type="hidden" name="wedding_id" value={focus.id} />
                              <button className="s" name="kind" value="acompte" type="submit">
                                Acompte
                              </button>
                              <button className="s" name="kind" value="facture" type="submit">
                                Facture
                              </button>
                              <button className="s" name="kind" value="avoir" type="submit">
                                Avoir
                              </button>
                            </form>
                          ) : quote.status === "sent" ? (
                            <span className="s">{quoteStatusLabel(quote.status)}</span>
                          ) : null}
                        </div>
                      ))}
                      {focus.coupleJoined ? null : (
                      <Link className="doc" href={`/mariage/${focus.id}/inviter`}>
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                          <circle cx="9" cy="7" r="4" />
                          <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
                        </svg>
                        <div className="nm">Inviter le couple</div>
                        <span className="s">Ouvrir</span>
                      </Link>
                      )}
                      <Link className="doc" href={`/mariage/${focus.id}/documents`}>
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                          <path d="M6 3h9l4 4v14H6z" />
                          <path d="M9 15c1.5-2 3-2 4.5 0s2 .5 2.5-.5" />
                        </svg>
                        <div className="nm">Contrat</div>
                        <span className="s">{contractLabel}</span>
                      </Link>
                      {focusInvoices.map((invoice) => {
                        const avoir = isAvoir(invoice);
                        const year = new Date(invoice.created_at).getFullYear();
                        const amount = avoir ? -Math.abs(invoice.amount_cents) : invoice.amount_cents;
                        return (
                          <div className="doc" key={invoice.id}>
                            <svg viewBox="0 0 24 24" aria-hidden="true">
                              <rect x="4" y="4" width="16" height="16" rx="2" />
                              <path d="M8 9h8M8 13h8M8 17h4" />
                            </svg>
                            <span className="nm">
                              {avoir ? `Avoir n° ${documentNumber("A", year, invoice.number)}` : `Facture ${invoice.title}`}
                              <small>
                                {formatEuros(amount)}
                                {invoice.vat_exempt === false ? "" : ` · ${vatLine}`}
                              </small>
                            </span>
                            <span className="s">{avoir ? "Émis" : invoice.status === "paid" ? "Payée" : "Impayée"}</span>
                          </div>
                        );
                      })}
                      <Link className="doc" href={`/mariage/${focus.id}/messages`}>
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                          <rect x="3" y="5" width="18" height="14" rx="2" />
                          <path d="M3 7l9 6 9-6" />
                        </svg>
                        <div className="nm">Mails</div>
                        <span className="s">Ouvrir</span>
                      </Link>
                      <Link className="doc" href={`/mariage/${focus.id}/documents`}>
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                          <rect x="3" y="5" width="18" height="14" rx="2" />
                          <circle cx="9" cy="11" r="2" />
                          <path d="M6 16c.8-2 5.2-2 6 0M15 10h3M15 14h3" />
                        </svg>
                        <div className="nm">Documents reçus du couple</div>
                        <span className="s">Voir</span>
                      </Link>
                    </div>
                    {preview ? (
                      <>
                        <div className="sec">
                          <span>Aperçu · Facture</span>
                        </div>
                        <div className="paper">
                          <div className="from">
                            <div>
                              <b>{session.vendor?.business_name || "Prestataire"}</b>
                            </div>
                            <div style={{ textAlign: "right" }}>
                              <b>Facture</b>
                              <br />
                              <span className="muted">{preview.title}</span>
                            </div>
                          </div>
                          <div className="kv" style={{ marginTop: 16 }}>
                            <span>Client</span>
                            <span>{weddingTitle(focus.partner_one_name, focus.partner_two_name)}</span>
                            <span>Prestation</span>
                            <span>
                              Mariage du {formatLongDate(focus.wedding_date)}
                              {focus.venue_name ? ` · ${focus.venue_name}` : ""}
                            </span>
                          </div>
                          <table>
                            <tbody>
                              <tr>
                                <td>{preview.title}</td>
                                <td>{formatEuros(preview.amount_cents)}</td>
                              </tr>
                              {depositDeduction > 0 && !acomptePayment ? (
                                <tr>
                                  <td>Acompte déjà versé</td>
                                  <td>{formatEuros(-depositDeduction)}</td>
                                </tr>
                              ) : null}
                              <tr className="tot">
                                <td>Total à payer</td>
                                <td>{formatEuros(previewDue)}</td>
                              </tr>
                            </tbody>
                          </table>
                          <div className="legal">{preview.vat_exempt === false ? "TVA 20 % incluse" : vatLine}</div>
                        </div>
                      </>
                    ) : null}
                    <div className="p-acts">
                      <Link className="go primary" href={`/mariage/${focus.id}/messages`}>
                        Préparer une relance
                      </Link>
                      {unpaidInvoice ? (
                        <form action={markInvoicePaid}>
                          <input type="hidden" name="id" value={unpaidInvoice.id} />
                          <input type="hidden" name="wedding_id" value={focus.id} />
                          <button className="go" type="submit">
                            Marquer payée
                          </button>
                        </form>
                      ) : null}
                      {preview ? (
                        <a className="go text" href={`/api/invoices/${preview.id}/pdf`}>
                          PDF
                        </a>
                      ) : null}
                    </div>
                    <div className="note">La relance reste un brouillon : rien n&apos;est envoyé sans votre clic. Dès réception du paiement, la facture est marquée payée.</div>
                    <div className="folds">
                      <details className="fold">
                        <summary className="fh">
                          <span>Échéancier de paiement</span>
                        </summary>
                        <div className="fb">
                          {focusInvoices.length === 0 ? <div className="ln"><span>Aucune échéance facturée</span></div> : null}
                          {focusInvoices.map((invoice) => (
                            <div className="ln" key={invoice.id}>
                              <span>{isAvoir(invoice) ? `Avoir n° ${documentNumber("A", new Date(invoice.created_at).getFullYear(), invoice.number)}` : invoice.title}</span>
                              <span>
                                {formatEuros(
                                  isAvoir(invoice)
                                    ? -Math.abs(invoice.amount_cents)
                                    : invoice.status === "paid"
                                      ? invoice.amount_cents
                                      : invoiceScheduleDueCents(invoice, focusInvoices, payments ?? []),
                                )} ·{" "}
                                {isAvoir(invoice) ? "émis" : invoice.status === "paid" ? "payée" : "à encaisser"}
                              </span>
                            </div>
                          ))}
                        </div>
                      </details>
                      <details className="fold">
                        <summary className="fh">
                          <span>Suivi des envois</span>
                        </summary>
                        <div className="fb">
                          {focusQuotes.map((quote) => (
                            <div className="ln" key={quote.id}>
                              <span>Devis {quote.title}</span>
                              <span>{quoteStatusLabel(quote.status)}</span>
                            </div>
                          ))}
                          {focusInvoices.map((invoice) => (
                            <div className="ln" key={invoice.id}>
                              <span>
                                {isAvoir(invoice)
                                  ? `Avoir n° ${documentNumber("A", new Date(invoice.created_at).getFullYear(), invoice.number)}`
                                  : `Facture ${invoice.title}`}
                              </span>
                              <span>{isAvoir(invoice) ? "Émis" : invoice.status === "paid" ? "Payée" : "Envoyée"}</span>
                            </div>
                          ))}
                        </div>
                      </details>
                      <details className="fold">
                        <summary className="fh">
                          <span>Historique des versions</span>
                        </summary>
                        <div className="fb">
                          {focusQuotes.map((quote) => (
                            <div className="ln" key={quote.id}>
                              <span>Devis {quote.number ? `n° ${quote.number}` : quote.title}</span>
                              <span>{quoteStatusLabel(quote.status)}</span>
                            </div>
                          ))}
                        </div>
                      </details>
                    </div>
                    {query.nouveau ? (
                      <QuoteForm
                        weddingId={focus.id}
                        category={session.vendor?.category ?? null}
                        assignment={
                          session.vendor
                            ? {
                                authorName: session.profile.full_name || session.vendor.business_name,
                                companyName: session.vendor.business_name,
                                beneficiary: weddingTitle(focus.partner_one_name, focus.partner_two_name),
                                vatExempt: documentSettings?.vatFranchise !== false,
                                vatNumber: "",
                                weddingLabel: `leur mariage du ${focus.wedding_date ?? "date à fixer"}`,
                              }
                            : null
                        }
                      />
                    ) : null}
                  </>
                );
              })()}
            </aside>
          </>
        ) : null}
      </div>
    </div>
  );
}
