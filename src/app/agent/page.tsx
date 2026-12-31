import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { MkBack, MkLegal } from "@/components/studio/mk-back";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "Agent" };

export default async function AgentPage({ searchParams }: { searchParams: Promise<{ v?: string }> }) {
  const session = await requireSession();
  if (session.profile.role !== "vendor") redirect("/espace");
  const view = (await searchParams).v === "actions" ? "actions" : "chat";
  return (
    <div className="mk-page">
      <MkBack href="/espace" label="Accueil" />
      <h1>Agent</h1>
      <div className="mk-tabs">
        <Link href="/agent?v=chat" className={view === "chat" ? "on" : ""}>
          Discussion
        </Link>
        <Link href="/agent?v=actions" className={view === "actions" ? "on" : ""}>
          À valider
        </Link>
      </div>
      {view === "chat" ? (
        <section style={{ marginTop: "1.2rem" }}>
          <p>Vous échangez avec l&apos;assistant IA de Ringlink.</p>
          <article className="mk-line" style={{ display: "grid" }}>
            <p>
              <strong>IA</strong> · Je peux préparer une relance ou estimer une déclaration. Rien n&apos;est envoyé sans
              votre validation.
            </p>
          </article>
          <form style={{ display: "flex", gap: "0.5rem", marginTop: "1rem" }}>
            <input name="q" placeholder="Prépare la relance d'un devis" style={{ flex: 1, minHeight: "2.75rem", borderRadius: 999, border: "1px solid rgba(31,42,34,0.28)", padding: "0 1rem" }} />
            <button className="mk-btn" type="button">
              Envoyer
            </button>
          </form>
          <p className="mk-muted">L&apos;IA peut se tromper. Aucun envoi à un couple sans votre validation.</p>
        </section>
      ) : (
        <section style={{ marginTop: "1.2rem" }}>
          <p>Les actions proposées restent à valider. L&apos;agent n&apos;envoie rien sans votre validation.</p>
          <p className="mk-line">Relance de devis · Rédigé par IA</p>
          <p className="mk-line">Rappel URSSAF · pour vous</p>
        </section>
      )}
      <MkLegal>AI Act : mention IA sur chaque réponse. Journal conservé 12 mois. Entraînement désactivé par défaut.</MkLegal>
    </div>
  );
}
