import Link from "next/link";
import { DeskTop, DeskTrial } from "@/components/vendor/desk-chrome";

export const WEDDING_TABS = [
  { id: "apercu", label: "Aperçu", suffix: "" },
  { id: "devis", label: "Devis & factures", suffix: "/devis" },
  { id: "documents", label: "Documents", suffix: "/documents" },
  { id: "planning", label: "Planning du jour J", suffix: "/jour" },
  { id: "reperage", label: "Repérage", suffix: "/reperage" },
  { id: "galerie", label: "Galerie & livraison", suffix: "/galerie" },
  { id: "messages", label: "Messages", suffix: "/messages" },
  { id: "equipe", label: "Équipe", suffix: "/equipe" },
] as const;

export function weddingTabId(path: string, weddingId: string): string {
  const base = `/mariage/${weddingId}`;
  if (path === base || path === `${base}/`) return "apercu";
  if (path.startsWith(`${base}/devis`)) return "devis";
  if (path.startsWith(`${base}/documents`) || path.startsWith(`${base}/autorisations`)) return "documents";
  if (path.startsWith(`${base}/jour`) || path.startsWith(`${base}/planning`)) return "planning";
  if (path.startsWith(`${base}/reperage`)) return "reperage";
  if (path.startsWith(`${base}/galerie`) || path.startsWith(`${base}/livraison`)) return "galerie";
  if (path.startsWith(`${base}/messages`)) return "messages";
  if (path.startsWith(`${base}/equipe`)) return "equipe";
  return "apercu";
}

export function VendorWeddingFiche({
  weddingId,
  title,
  meta,
  status,
  trial,
  unread,
  activeTab,
  children,
}: {
  weddingId: string;
  title: string;
  meta: string;
  status: string;
  trial: string | null;
  unread: number;
  activeTab: string;
  children: React.ReactNode;
}) {
  const tabs = WEDDING_TABS.map((tab) => ({
    ...tab,
    href: `/mariage/${weddingId}${tab.suffix}`,
  }));
  return (
    <div className="mqv mqv-fiche">
      <DeskTrial text={trial} />
      <div className="mqv-shell">
        <DeskTop backHref="/espace" backLabel="Accueil" unread={unread} />
        <div className="mqv-fiche-head">
          <div>
            <p className="mqv-kicker">Fiche mariage</p>
            <h1>{title}</h1>
            <p className="mqv-meta">{meta}</p>
            <p className="mqv-status">{status}</p>
          </div>
          <div className="mqv-quick">
            <Link className="mqv-chip is-primary" href={`/mariage/${weddingId}/messages`}>
              Écrire au couple
            </Link>
            <Link className="mqv-chip" href={`/mariage/${weddingId}/jour`}>
              Planning
            </Link>
            <Link className="mqv-chip" href={`/mariage/${weddingId}/galerie`}>
              Livrer
            </Link>
          </div>
        </div>
        <div className="mqv-tabs-wrap">
          <nav className="mqv-tabs" aria-label="Fiche mariage">
            {tabs.map((tab) => (
              <Link key={tab.id} className={`mqv-tab${tab.id === activeTab ? " is-active" : ""}`} href={tab.href}>
                {tab.label}
              </Link>
            ))}
          </nav>
          <div className="mqv-tabs-fade" aria-hidden="true" />
          <details className="mqv-tab-more">
            <summary>Plus</summary>
            <div className="mqv-tab-menu">
              {tabs.map((tab) => (
                <Link key={tab.id} className={tab.id === activeTab ? "is-active" : undefined} href={tab.href}>
                  {tab.label}
                </Link>
              ))}
            </div>
          </details>
        </div>
        <div className={activeTab === "apercu" ? undefined : "mqv-fiche-body"}>{children}</div>
      </div>
    </div>
  );
}
