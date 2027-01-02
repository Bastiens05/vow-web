import { MqBack } from "@/components/studio/mq-back";
import { requireSession } from "@/server/session";
import { redirect } from "next/navigation";
import { tradeFromVendor } from "@/trades";

export default async function ImportPage() {
  const session = await requireSession();
  if (session.profile.role !== "vendor") redirect("/espace");
  const trade = tradeFromVendor(session.vendor);
  const drive = process.env.FEATURE_GOOGLE_DRIVE === "true";
  return (
    <div className="mq-reglages">
      <div className="wrap">
        <header className="top">
          <MqBack href="/reglages" label="Réglages" />
        </header>
        <h1>Importer</h1>
        <form action="/api/import/clients" method="post" encType="multipart/form-data">
          <label>
            {trade.photoModules ? "Clients Pixieset ou CSV" : "Clients CSV"}
            <input type="file" name="file" accept=".csv,text/csv" required />
          </label>
          <button type="submit">Importer les clients</button>
        </form>
        {trade.photoModules ? (
          <>
        <form action="/api/import/photos" method="post" encType="multipart/form-data">
          <label>
            Photos en zip
            <input type="file" name="file" accept=".zip,application/zip" required />
          </label>
          <button type="submit">Importer le zip</button>
        </form>
        <form action="/api/import/photos" method="post">
          <label>
            Dossier Google Drive
            <input name="drive" placeholder="Lien du dossier" disabled={!drive} />
          </label>
          <button type="submit" disabled={!drive}>
            Importer depuis Drive
          </button>
        </form>
        {!drive ? <p>Google Drive reste derrière un drapeau : les identifiants OAuth ne sont pas configurés. Le CSV et le zip restent disponibles.</p> : null}
          </>
        ) : (
          <p>L&apos;import CSV reste disponible. Les imports photo sont réservés au module photo.</p>
        )}
      </div>
    </div>
  );
}
