import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireSession } from "@/server/session";
import { listMyWeddings } from "@/server/data";
import { weddingTitle } from "@/lib/domain/format";

export const metadata: Metadata = { title: "Import Pixieset" };

export default async function PixiesetImportPage({ searchParams }: { searchParams: Promise<{ etape?: string }> }) {
  const session = await requireSession();
  if (session.profile.role !== "vendor") redirect("/espace");
  const step = (await searchParams).etape ?? "import";
  const weddings = (await listMyWeddings(session.userId)).filter((wedding) => !wedding.is_demo);

  return (
    <div className="mq-livraisons">
      <div className="wrap galerie-wrap">
        <p className="fine">
          <Link href="/galerie">Galeries</Link>
        </p>
        <h1>Import</h1>
        <p className="fine">Source de l’import : Pixieset. L’import se fait par zip, sans connexion à Pixieset.</p>
        <ol className="galerie-steps">
          <li className={step === "import" ? "on" : ""}>1. Fichier</li>
          <li className={step === "choix" ? "on" : ""}>2. Choix des galeries</li>
          <li className={step === "progression" ? "on" : ""}>3. Import</li>
          <li className={step === "verification" ? "on" : ""}>4. Vérification</li>
        </ol>
        {step === "import" ? (
          <section className="galerie-share">
            <h2>Déposer les exports Pixieset</h2>
            <p className="fine">Un zip Gallery Download par galerie. Les dossiers du zip deviennent les sections.</p>
            <Link className="galerie-btn" href="/galerie/import?etape=choix">
              Continuer
            </Link>
          </section>
        ) : null}
        {step === "choix" ? (
          <section className="galerie-share">
            <h2>Choisir les galeries</h2>
            {weddings.map((wedding) => (
              <label key={wedding.id}>
                <input type="checkbox" defaultChecked /> {weddingTitle(wedding.partner_one_name, wedding.partner_two_name)}
              </label>
            ))}
            <Link className="galerie-btn" href="/galerie/import?etape=progression">
              Importer
            </Link>
          </section>
        ) : null}
        {step === "progression" ? (
          <section className="galerie-share">
            <h2>Import en cours</h2>
            <p className="fine">Chaque galerie affiche sa progression. Ouvrez la galerie du mariage pour déposer le zip et suivre l’envoi photo par photo.</p>
            {weddings.slice(0, 3).map((wedding) => (
              <p key={wedding.id}>
                <Link href={`/mariage/${wedding.id}/galerie`}>{weddingTitle(wedding.partner_one_name, wedding.partner_two_name)}</Link>
              </p>
            ))}
            <Link className="galerie-btn" href="/galerie/import?etape=verification">
              Voir la vérification
            </Link>
          </section>
        ) : null}
        {step === "verification" ? (
          <section>
            <h2>Vérification</h2>
            <table className="galerie-check">
              <thead>
                <tr>
                  <th>Galerie</th>
                  <th>Photos</th>
                  <th>Écart</th>
                  <th>Intégrité</th>
                </tr>
              </thead>
              <tbody>
                {weddings.map((wedding) => (
                  <tr key={wedding.id}>
                    <td>{weddingTitle(wedding.partner_one_name, wedding.partner_two_name)}</td>
                    <td>À contrôler dans la galerie</td>
                    <td>—</td>
                    <td>En attente</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        ) : null}
      </div>
    </div>
  );
}
