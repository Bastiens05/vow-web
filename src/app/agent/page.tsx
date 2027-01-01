import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { MqBack } from "@/components/studio/mq-back";
import { AgentChat } from "@/components/studio/agent-chat";
import { MorningBrief } from "@/components/studio/morning-brief";
import { requireSession } from "@/server/session";
import { loadAgentDrafts } from "@/server/agent-drafts";
import { loadAgentNames } from "@/server/agent-names";
import { loadMorningBrief } from "@/server/morning-brief";
import { decideAgentDraft } from "@/server/actions/agent-drafts";

export async function generateMetadata({ searchParams }: { searchParams: Promise<{ v?: string }> }): Promise<Metadata> {
  return { title: (await searchParams).v === "chat" ? "Discussion" : "Agent" };
}

export default async function AgentPage({ searchParams }: { searchParams: Promise<{ v?: string }> }) {
  const session = await requireSession();
  if (session.profile.role !== "vendor" || !session.vendor) redirect("/espace");
  const view = (await searchParams).v ?? "accueil";
  const [drafts, assistants, brief] = await Promise.all([
    loadAgentDrafts(session.vendor.id),
    loadAgentNames(session.vendor.id),
    loadMorningBrief(session.userId, session.vendor.id),
  ]);
  const pending = drafts.filter((draft) => draft.status === "a_valider");

  return (
    <div className="mq-agent">
      <div className="wrap">
        <header className="top">
          <MqBack href="/espace" label="Agent" />
          <span className="topr">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 3l7 3v5c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6z" />
              <path d="M9 12l2 2 4-4" />
            </svg>
            Réservé aux prestataires
          </span>
        </header>
        <MorningBrief lines={brief} />
        {view === "accueil" || view === "avalider" ? (
          <section className="center">
            <div className="big">
              {pending.length}
              <small>{pending.length > 1 ? "actions à valider" : "action à valider"}</small>
            </div>
            <div className="sub">L&apos;agent prépare. Vous validez chaque envoi.</div>
          </section>
        ) : null}
        <div className="tabrow">
          <nav className="tabs">
            <Link className={view === "accueil" || view === "avalider" ? "on" : ""} href="/agent">
              À valider
            </Link>
            <Link className={view === "chat" ? "on" : ""} href="/agent?v=chat">
              Discussion
            </Link>
            <Link className={view === "historique" ? "on" : ""} href="/agent?v=historique">
              Historique
            </Link>
            <Link className={view === "autonomie" ? "on" : ""} href="/agent?v=autonomie">
              Autonomie
            </Link>
          </nav>
        </div>
        {view === "accueil" || view === "avalider" ? (
          <>
            {pending.length === 0 ? <p className="fine">Aucun brouillon en attente.</p> : null}
            {pending.map((draft) => (
              <article className="act" key={draft.id}>
                <div>
                  <div className="k">
                    <span>{draft.domain}</span>
                    <span className="tag">IA</span>
                  </div>
                  <h2>{draft.title}</h2>
                  <p className="d">{draft.body}</p>
                </div>
                <div className="acts">
                  <form action={decideAgentDraft}>
                    <input type="hidden" name="id" value={draft.id} />
                    <button className="btn small primary" name="decision" value="valide" type="submit">
                      Valider
                    </button>
                  </form>
                  <form action={decideAgentDraft}>
                    <input type="hidden" name="id" value={draft.id} />
                    <button className="btn small" name="decision" value="ignore" type="submit">
                      Ignorer
                    </button>
                  </form>
                </div>
              </article>
            ))}
            <p className="limits">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 3l7 3v5c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6z" />
                <path d="M9 12l2 2 4-4" />
              </svg>
              <span>
                <b>L&apos;agent n&apos;envoie rien sans votre validation.</b> Aucun message, devis, publication ou déclaration ne part vers un
                couple, un tiers ou l&apos;URSSAF sans votre accord. Les brouillons sont rédigés par une intelligence artificielle et signalés
                comme tels.
              </span>
            </p>
          </>
        ) : null}
        {view === "chat" ? (
          <>
            <h1 className="chat-title">Discussion</h1>
            <AgentChat names={assistants.names} ready={assistants.ready} />
          </>
        ) : null}
        {view === "historique" ? <p>Journal conservé 12 mois.</p> : null}
        {view === "autonomie" ? <p>L&apos;agent ne publie rien et n&apos;envoie rien sans votre accord.</p> : null}
      </div>
    </div>
  );
}
