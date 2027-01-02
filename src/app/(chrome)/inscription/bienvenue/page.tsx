import Link from "next/link";
import { redirect } from "next/navigation";
import { isVendorPlan, planLabel } from "@/lib/domain/plans";
import { SIGNUP_METIERS } from "@/lib/domain/vendor-signup";
import { getSession } from "@/server/session";
import "@/styles/maquette-inscription.css";

export default async function VendorSignupWelcomePage() {
  const session = await getSession();
  if (!session) redirect("/connexion");
  if (session.profile.role !== "vendor") redirect("/espace");
  const firstName = session.profile.full_name.split(" ")[0] || "vous";
  const intended = session.billing && "intended_plan" in session.billing ? session.billing.intended_plan : null;
  const plan = intended && isVendorPlan(intended) ? intended : "pro";
  const metier = SIGNUP_METIERS.find((item) => item.id === session.vendor?.category)?.label ?? "";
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
          <p className="mi-lead">
            {session.vendor?.business_name ?? "Votre espace"}
            {metier ? ` · ${metier}` : ""}
          </p>
          <p>
            Votre essai Pro dure 14 jours, sans carte. La formule retenue pour la suite est {planLabel(plan)}.
          </p>
          <Link className="mi-next" href="/espace">
            Ouvrir mon espace
          </Link>
        </section>
      </main>
    </div>
  );
}
