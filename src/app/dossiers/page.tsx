import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { MkBack, MkLegal } from "@/components/studio/mk-back";
import { formatEuros } from "@/lib/domain/money";
import { formatLongDate, weddingTitle } from "@/lib/domain/format";
import { createClient } from "@/lib/supabase/server";
import { listMyWeddings } from "@/server/data";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "Dossiers" };

export default async function DossiersPage({
  searchParams,
}: {
  searchParams: Promise<{ vue?: string; mariage?: string }>;
}) {
  const session = await requireSession();
  if (session.profile.role !== "vendor") redirect("/espace");
  const query = await searchParams;
  const weddings = (await listMyWeddings(session.userId)).filter((wedding) => !wedding.is_demo);
  const supabase = await createClient();
  const ids = weddings.map((wedding) => wedding.id);
  const [{ data: quotes }, { data: invoices }] = await Promise.all([
    ids.length ? supabase.from("quotes").select("id, wedding_id, status, amount_cents, title, number").in("wedding_id", ids) : Promise.resolve({ data: [] }),
    ids.length ? supabase.from("invoices").select("id, wedding_id, status, amount_cents, title, number").in("wedding_id", ids) : Promise.resolve({ data: [] }),
  ]);
  const pendingQuotes = (quotes ?? []).filter((quote) => quote.status === "sent");
  const unpaid = (invoices ?? []).filter((invoice) => invoice.status !== "paid");
  const todos = [
    ...unpaid.map((invoice) => ({
      href: `/dossiers?mariage=${invoice.wedding_id}`,
      label: `Relancer la facture · ${formatEuros(invoice.amount_cents)}`,
    })),
    ...pendingQuotes.map((quote) => ({
      href: `/dossiers?mariage=${quote.wedding_id}`,
      label: `Relancer le devis ${quote.title}`,
    })),
  ];
  const focus = weddings.find((wedding) => wedding.id === query.mariage) ?? null;
  const vue = query.vue === "couples" || query.mariage ? "couples" : "afaire";

  return (
    <div className="mk-page">
      <MkBack href="/espace" label="Accueil" />
      <div style={{ display: "flex", justifyContent: "space-between", gap: "1rem", alignItems: "end" }}>
        <h1>Dossiers</h1>
        <Link href="/espace/mariages/nouveau" className="mk-btn-outline">
          Nouveau
        </Link>
      </div>
      <p className="mk-hero-num" style={{ marginTop: "1.8rem" }}>
        {todos.length}
      </p>
      <p>{todos.length > 1 ? "choses à faire" : "chose à faire"}</p>
      <div className="mk-tabs">
        <Link href="/dossiers" className={vue === "afaire" ? "on" : ""}>
          À faire
        </Link>
        <Link href="/dossiers?vue=couples" className={vue === "couples" ? "on" : ""}>
          Couples
        </Link>
        <Link href="/reglages#documents">Réglages des documents</Link>
      </div>
      {vue === "afaire" ? (
        todos.length === 0 ? (
          <p style={{ marginTop: "2rem" }}>Tout est à jour</p>
        ) : (
          <ul style={{ listStyle: "none", padding: 0 }}>
            {todos.map((todo) => (
              <li key={todo.label} className="mk-line">
                <span style={{ flex: 1 }}>{todo.label}</span>
                <Link href={todo.href} className="mk-btn">
                  Ouvrir
                </Link>
              </li>
            ))}
          </ul>
        )
      ) : (
        <ul style={{ listStyle: "none", padding: 0 }}>
          {weddings.map((wedding) => (
            <li key={wedding.id}>
              <Link href={`/dossiers?mariage=${wedding.id}`} className="mk-line">
                <span style={{ flex: 1 }}>
                  {weddingTitle(wedding.partner_one_name, wedding.partner_two_name)}
                  <small className="mk-muted" style={{ display: "block" }}>
                    {formatLongDate(wedding.wedding_date)}
                  </small>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {focus ? (
        <section style={{ marginTop: "1.5rem" }}>
          <h2 style={{ fontWeight: 300 }}>{weddingTitle(focus.partner_one_name, focus.partner_two_name)}</h2>
          {(quotes ?? [])
            .filter((quote) => quote.wedding_id === focus.id)
            .map((quote) => (
              <p key={quote.id} className="mk-line">
                <span style={{ flex: 1 }}>
                  Devis {quote.title} · {formatEuros(quote.amount_cents)}
                </span>
                <a className="mk-btn-outline" href={`/api/quotes/${quote.id}/pdf`}>
                  PDF
                </a>
              </p>
            ))}
          {(invoices ?? [])
            .filter((invoice) => invoice.wedding_id === focus.id)
            .map((invoice) => (
              <p key={invoice.id} className="mk-line">
                <span style={{ flex: 1 }}>
                  Facture {invoice.title} · {formatEuros(invoice.amount_cents)}
                </span>
                <a className="mk-btn-outline" href={`/api/invoices/${invoice.id}/pdf`}>
                  PDF
                </a>
              </p>
            ))}
          <p>
            <Link href={`/mariage/${focus.id}/messages`}>Ouvrir les messages</Link>
          </p>
        </section>
      ) : null}
      <p style={{ marginTop: "1.2rem" }}>
        <Link href="/premier-rdv">Premier rendez-vous</Link>
      </p>
      <MkLegal>
        Un devis n&apos;est pas obligatoire, l&apos;information précontractuelle l&apos;est. Les CGV sont remises avant le
        contrat. Conservation des factures : 10 ans.
      </MkLegal>
    </div>
  );
}
