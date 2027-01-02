import Image from "next/image";
import Link from "next/link";
import { signOut } from "@/server/actions/auth";
import { MorningBrief } from "@/components/studio/morning-brief";
import type { BriefLine } from "@/lib/domain/morning-brief";
import type { VendorCategory } from "@/lib/domain/categories";
import { vendorSpaceTitle } from "@/lib/domain/vendor-space";

const CHEVRON = (
  <svg className="chevron" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M9 6l6 6-6 6" />
  </svg>
);

export function VendorHomeScreen({
  name,
  weddingId,
  category,
  weekendLabel,
  seasonInfo,
  dossierInfo,
  deliveryInfo,
  comptaInfo,
  marketingInfo,
  brief = [],
}: {
  name: string;
  upcomingCount: number;
  weddingId: string | null;
  category: VendorCategory | null;
  nextLabel?: string;
  todoCount?: number;
  deliveryLabel?: string;
  urssafLabel?: string;
  weekendLabel?: string;
  seasonInfo?: string;
  dossierInfo?: string;
  deliveryInfo?: string;
  comptaInfo?: string;
  marketingInfo?: string;
  brief?: BriefLine[];
}) {
  const dayHref = weddingId ? `/mariage/${weddingId}/jour` : "/mariages";
  return (
    <div className="mq-home">
      <div className="wrap">
        <header>
          <Link className="logo" href="/espace">
            RINGLINK
          </Link>
          <div className="home-actions">
            <form action={signOut} data-allow-readonly="">
              <button className="logout" type="submit">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                  <path d="M16 17l5-5-5-5M21 12H9" />
                </svg>
                Se déconnecter
              </button>
            </form>
          </div>
        </header>
        <section className="intro">
          <div>
            <p className="eyebrow">{vendorSpaceTitle(category)}</p>
            <h1>Bonjour {name}</h1>
          </div>
        </section>
        <MorningBrief lines={brief} compact />
        <div className="photo">
          <Image src="/mockup/couple.jpg" alt="Les mariés" fill sizes="(max-width: 899px) 100vw, 1180px" quality={60} preload />
          <Link className="photo-change" href="/reglages?v=photo">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M15 5l4 4M4 20l4.5-1L20 7.5a2.1 2.1 0 0 0-3-3L5.5 16 4 20z" />
            </svg>
            Changer la photo
          </Link>
        </div>
        {weekendLabel ? (
          <div className="upcoming">
            <span>
              {weekendLabel} · <Link href={dayHref}>Ouvrir la fiche jour J</Link>
            </span>
          </div>
        ) : null}
        <nav className="quick" aria-label="Actions rapides">
          <Link className="quick-action quick-primary" href="/espace/mariages/nouveau">
            <span className="quick-icon">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 5v14M5 12h14" />
              </svg>
            </span>
            <span>Nouveau mariage</span>
          </Link>
          <Link className="quick-action" href={dayHref}>
            <span className="quick-icon">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7v5l3 2" />
              </svg>
            </span>
            <span>Fiche jour J</span>
          </Link>
          <Link className="quick-action" href="/messages">
            <span className="quick-icon">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M21 11.5a8.5 8.5 0 0 1-12.6 7.4L3 20l1.1-5.4A8.5 8.5 0 1 1 21 11.5z" />
              </svg>
            </span>
            <span>Messages</span>
          </Link>
          <Link className="quick-action" href="/agent">
            <span className="quick-icon">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" />
                <path d="M19 16v4M17 18h4" />
              </svg>
            </span>
            <span>Agent</span>
          </Link>
        </nav>
        <main className="sections" aria-label="Rubriques">
          <div className="sections-col">
            <Link className="section-row" href="/mariages">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <rect x="3" y="5" width="18" height="16" rx="2" />
                <path d="M16 3v4M8 3v4M3 11h18" />
              </svg>
              <span className="section-name">Ma saison</span>
              <span className="section-info">{seasonInfo || "J- · prochain mariage"}</span>
              {CHEVRON}
            </Link>
            <Link className="section-row" href="/dossiers?vue=couples">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
              </svg>
              <span className="section-name">Dossiers</span>
              <span className="section-info">{dossierInfo || "À jour"}</span>
              {CHEVRON}
            </Link>
            <Link className="section-row" href={weddingId ? `/dossiers?mariage=${weddingId}` : "/dossiers?vue=couples"}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M6 3h9l4 4v14H6z" />
                <path d="M9 12h6M9 16h6" />
              </svg>
              <span className="section-name">Devis et factures</span>
              <span className="section-info">Dossier du mariage</span>
              {CHEVRON}
            </Link>
            <Link className="section-row" href={weddingId ? `/mariage/${weddingId}/documents` : "/dossiers?vue=couples"}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M6 3h9l4 4v14H6z" />
                <path d="M9 15c1.5-2 3-2 4.5 0s2 .5 2.5-.5" />
              </svg>
              <span className="section-name">Documents</span>
              <span className="section-info">Contrats et pièces</span>
              {CHEVRON}
            </Link>
            <Link className="section-row" href="/livraisons">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <rect x="3" y="3" width="18" height="18" rx="2" />
                <circle cx="8.5" cy="8.5" r="1.5" />
                <path d="M21 15l-5-5L5 21" />
              </svg>
              <span className="section-name">Livraisons</span>
              <span className="section-info">{deliveryInfo || "Galeries"}</span>
              {CHEVRON}
            </Link>
          </div>
          <div className="sections-col">
            <Link className="section-row" href="/comptabilite">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <rect x="5" y="3" width="14" height="18" rx="2" />
                <path d="M8 7h8M8 12h2M14 12h2M8 16h2M14 16h2" />
              </svg>
              <span className="section-name">Comptabilité</span>
              <span className="section-info">{comptaInfo || "Encaissements"}</span>
              {CHEVRON}
            </Link>
            <Link className="section-row" href="/marketing">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M3 11v3h4l10 5V6L7 11z" />
                <path d="M7 14l2 6h3l-2-5M20 10v5" />
              </svg>
              <span className="section-name">Marketing</span>
              <span className="section-info">{marketingInfo || "Publications et avis"}</span>
              {CHEVRON}
            </Link>
            <Link className="section-row" href="/reglages">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="3" />
                <path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1" />
              </svg>
              <span className="section-name">Réglages</span>
              <span className="section-info">Compte à jour</span>
              {CHEVRON}
            </Link>
          </div>
        </main>
      </div>
    </div>
  );
}
