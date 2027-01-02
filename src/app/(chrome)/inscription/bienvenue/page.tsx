import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/server/session";
import "@/styles/maquette-inscription.css";

export default async function VendorSignupWelcomePage() {
  const session = await getSession();
  if (!session) redirect("/connexion");
  if (session.profile.role !== "vendor") redirect("/espace");
  const firstName = session.profile.full_name.split(" ")[0] || "vous";
  return (
    <div className="mi">
      <header className="mi-top">
        <span className="mi-back is-hidden" aria-hidden="true">
          ←
        </span>
        <p className="mi-brand">RINGLINK</p>
        <p className="mi-progress">7 / 7</p>
      </header>
      <div className="mi-bar" aria-hidden="true">
        <span style={{ width: "100%" }} />
      </div>
      <main className="mi-main">
        <section className="mi-welcome">
          <p className="mi-kicker">C’est prêt</p>
          <h1>Bienvenue, {firstName}</h1>
          <p className="mi-lead">{session.vendor?.business_name ?? "Votre espace prestataire"}</p>
          <p>Votre essai Pro dure 14 jours, sans carte bancaire.</p>
          <Link className="mi-next" href="/espace">
            Ouvrir mon espace
          </Link>
        </section>
      </main>
    </div>
  );
}
