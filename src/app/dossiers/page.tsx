import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { QuoteForm } from "@/components/wedding/ledger-forms";
import { formatEuros } from "@/lib/domain/money";
import { formatLongDate, weddingTitle } from "@/lib/domain/format";
import { createClient } from "@/lib/supabase/server";
import { listMyWeddings } from "@/server/data";
import { requireSession } from "@/server/session";
import { signOut } from "@/server/actions/auth";

export const metadata: Metadata = { title: "Dossiers" };

export default async function DossiersPage({
  searchParams,
}: {
  searchParams: Promise<{ vue?: string; mariage?: string; q?: string; nouveau?: string }>;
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
  const needle = (query.q ?? "").trim().toLowerCase();
  const visible = needle
    ? weddings.filter((wedding) => weddingTitle(wedding.partner_one_name, wedding.partner_two_name).toLowerCase().includes(needle))
    : weddings;
  const focus = weddings.find((wedding) => wedding.id === query.mariage) ?? null;
  const vue = query.vue === "archives" ? "archives" : query.vue === "couples" || query.mariage || query.nouveau ? "couples" : "afaire";
  const archives = visible.filter((wedding) => wedding.wedding_date < new Date().toISOString().slice(0, 10));
  const current = visible.filter((wedding) => wedding.wedding_date >= new Date().toISOString().slice(0, 10));

  return (
    <div className="mq-dossiers">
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
            <form action={signOut}>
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
              <svg viewBox="0 0 24 24">
                <circle cx="11" cy="11" r="6.5" />
                <path d="M20 20l-4.2-4.2" />
              </svg>
              <input name="q" defaultValue={query.q ?? ""} placeholder="Rechercher un couple, une facture…" aria-label="Rechercher" />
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
        </Link>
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
                <div className="t">{todo.label}</div>
                <Link className="go primary" href={todo.href}>
                  Ouvrir
                </Link>
              </div>
            ))}
          </div>
        ) : null}
        {vue !== "afaire" || focus ? (
          <div className="couples">
            {(vue === "archives" ? archives : current).map((wedding) => (
              <Link key={wedding.id} className="cp" href={`/dossiers?mariage=${wedding.id}`}>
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
          <section style={{ marginTop: 28 }}>
            <h2>{weddingTitle(focus.partner_one_name, focus.partner_two_name)}</h2>
            {(quotes ?? [])
              .filter((quote) => quote.wedding_id === focus.id)
              .map((quote) => (
                <p key={quote.id} className="row">
                  <span className="grow">
                    Devis {quote.title} · {formatEuros(quote.amount_cents)}
                  </span>
                  <a href={`/api/quotes/${quote.id}/pdf`}>PDF</a>
                </p>
              ))}
            {query.nouveau ? <QuoteForm weddingId={focus.id} category={session.vendor?.category ?? null} /> : null}
          </section>
        ) : null}
      </div>
    </div>
  );
}
