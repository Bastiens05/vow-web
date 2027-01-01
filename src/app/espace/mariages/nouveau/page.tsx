import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { WeddingForm } from "@/components/wedding/wedding-form";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "Nouveau mariage" };

export default async function NewWeddingPage({ searchParams }: { searchParams: Promise<{ choix?: string }> }) {
  const session = await requireSession();
  if (session.profile.role !== "vendor") redirect("/espace");
  const choix = (await searchParams).choix;
  if (choix === "signe") {
    return (
      <div className="mq-rdv">
        <div className="wrap" style={{ maxWidth: 760, margin: "0 auto", padding: 32 }}>
          <Link href="/espace/mariages/nouveau">← Nouveau mariage</Link>
          <h1 style={{ margin: "24px 0" }}>Mariage déjà signé</h1>
          <WeddingForm />
        </div>
      </div>
    );
  }
  return (
    <div className="mq-home">
      <div className="wrap" style={{ filter: "blur(0px)" }}>
        <header>
          <Link className="logo" href="/espace">
            RINGLINK
          </Link>
        </header>
        <section className="intro">
          <div>
            <p className="eyebrow">Espace photographe et vidéaste</p>
            <h1>Nouveau mariage</h1>
          </div>
        </section>
      </div>
      <aside
        style={{
          position: "fixed",
          top: 0,
          right: 0,
          width: "min(440px, 100%)",
          height: "100dvh",
          background: "#fff",
          padding: "28px 28px 40px",
          boxShadow: "-18px 0 40px rgba(31,42,34,.08)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <Link href="/espace">Accueil</Link>
          <Link href="/espace" aria-label="Fermer">
            ×
          </Link>
        </div>
        <h1 style={{ fontWeight: 300, fontSize: 40, margin: "28px 0" }}>Nouveau mariage</h1>
        <Link href="/premier-rdv" style={{ display: "block", padding: "18px 0", borderTop: "1px solid rgba(31,42,34,.08)" }}>
          <strong>Premier rendez-vous</strong>
          <div style={{ color: "#5f6e65" }}>Appel, visio ou rencontre en personne</div>
        </Link>
        <Link href="/espace/mariages/nouveau?choix=signe" style={{ display: "block", padding: "18px 0", borderTop: "1px solid rgba(31,42,34,.08)" }}>
          <strong>Mariage déjà signé</strong>
          <div style={{ color: "#5f6e65" }}>Créer directement le dossier du mariage</div>
        </Link>
      </aside>
    </div>
  );
}
