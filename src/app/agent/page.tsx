import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { MqBack } from "@/components/studio/mq-back";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "Agent" };

const ACTIONS = [
  { id: "relance", kind: "Relance de devis", title: "Relancer un devis sans réponse", detail: "Le brouillon reste à valider." },
  { id: "reponse", kind: "Réponse à préparer", title: "Répondre à une demande", detail: "Rien n'est envoyé sans votre validation." },
  { id: "urssaf", kind: "Rappel URSSAF", title: "Préparer la déclaration", detail: "Pour vous. Rien n'est transmis." },
  { id: "livraison", kind: "Livraison", title: "Préparer une livraison", detail: "Rien n'est envoyé sans votre validation." },
  { id: "publication", kind: "Publication", title: "Préparer une publication", detail: "Seulement avec l'accord écrit des mariés." },
];

export default async function AgentPage({ searchParams }: { searchParams: Promise<{ v?: string }> }) {
  const session = await requireSession();
  if (session.profile.role !== "vendor") redirect("/espace");
  const view = (await searchParams).v ?? "accueil";
  return (
    <div className="mq-agent">
      <div className="wrap">
        <header className="top">
          <MqBack href="/espace" label="Agent" />
          <span className="topr">Réservé aux prestataires</span>
        </header>
        {view === "accueil" || view === "avalider" ? (
          <>
            <section className="center">
              <div className="big">
                {ACTIONS.length}
                <small>actions à valider</small>
              </div>
              <div className="sub">L&apos;agent prépare. Vous validez chaque envoi.</div>
            </section>
            <div className="tabrow">
              <nav className="tabs">
                <Link className="on" href="/agent">
                  À valider
                </Link>
                <Link href="/agent?v=chat">Discussion</Link>
                <Link href="/agent?v=historique">Historique</Link>
                <Link href="/agent?v=autonomie">Autonomie</Link>
              </nav>
              <span className="topr">
                {new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Paris" }).format(new Date())}
              </span>
            </div>
            {ACTIONS.map((action) => (
              <article className="act" key={action.id}>
                <div>
                  <div className="k">
                    <span>{action.kind}</span>
                    <span className="tag">Rédigé par IA</span>
                  </div>
                  <h2>{action.title}</h2>
                  <p className="d">{action.detail}</p>
                </div>
                <div className="acts">
                  <Link className="btn small primary" href={`/agent?v=action&a=${action.id}`}>
                    Valider
                  </Link>
                  <Link className="btn small" href={`/agent?v=action&a=${action.id}`}>
                    Modifier
                  </Link>
                  <Link className="btn small" href="/agent">
                    Ignorer
                  </Link>
                </div>
              </article>
            ))}
            <p className="fine" style={{ marginTop: 28 }}>
              L&apos;agent n&apos;envoie rien sans votre validation. Aucun message, devis, publication ou déclaration ne part vers un
              couple, un tiers ou l&apos;URSSAF sans votre accord. Les brouillons sont rédigés par une intelligence artificielle et
              signalés comme tels.
            </p>
          </>
        ) : null}
        {view === "chat" ? (
          <section>
            <div className="tabrow">
              <nav className="tabs">
                <Link href="/agent">À valider</Link>
                <Link className="on" href="/agent?v=chat">
                  Discussion
                </Link>
                <Link href="/agent?v=historique">Historique</Link>
                <Link href="/agent?v=autonomie">Autonomie</Link>
              </nav>
            </div>
            <p>Vous échangez avec l&apos;assistant IA de Ringlink. Aucun envoi à un couple sans votre validation.</p>
            <p>
              <strong>IA</strong> · Je peux préparer une relance ou un devis. Rien n&apos;est envoyé sans votre validation.
            </p>
          </section>
        ) : null}
        {view === "historique" ? <p>Journal conservé 12 mois.</p> : null}
        {view === "autonomie" ? <p>L&apos;agent ne publie rien et n&apos;envoie rien sans votre accord.</p> : null}
        {view === "action" ? <p>Texte généré par IA, relu et envoyé sous votre responsabilité.</p> : null}
      </div>
    </div>
  );
}
