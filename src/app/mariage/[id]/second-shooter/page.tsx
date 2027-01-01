import { MqBack } from "@/components/studio/mq-back";
import { getWeddingSpace } from "@/server/data";

export default async function SecondShooterPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await getWeddingSpace(id);
  return (
    <div className="mq-saison">
      <div className="wrap">
        <header className="top">
          <MqBack href={`/mariage/${id}`} label="Ma saison" />
        </header>
        <div className="heading">
          <div>
            <h1>Second shooter</h1>
            <p>Invitation gratuite sur toutes les formules. Rappel URSSAF à 6 mois.</p>
          </div>
        </div>
        <div className="row">
          <span className="grow">
            Contrat de sous-traitance
            <small>À préparer avant le jour J</small>
          </span>
        </div>
        <div className="row">
          <span className="grow">
            Attestation URSSAF
            <small>Rappel 6 mois</small>
          </span>
        </div>
      </div>
    </div>
  );
}
