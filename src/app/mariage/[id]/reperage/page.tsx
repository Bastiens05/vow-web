import { MqBack } from "@/components/studio/mq-back";
import { getWeddingSpace } from "@/server/data";

export default async function ReperagePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const space = await getWeddingSpace(id);
  return (
    <div className="mq-saison">
      <div className="wrap">
        <header className="top">
          <MqBack href={`/mariage/${id}`} label="Ma saison" />
        </header>
        <div className="heading">
          <div>
            <h1>Repérage</h1>
            <p>{space.wedding.venue_name || "Lieu à préciser"}</p>
          </div>
        </div>
        <div className="venue-photos">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/mockup/reception.jpg" alt="Lieu de réception" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/mockup/jardin.jpg" alt="Jardin" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/mockup/ceremonie.jpg" alt="Cérémonie" />
        </div>
        <div className="two">
          <section>
            <h2>Lumière</h2>
            <div className="row">
              <span className="time" style={{ width: 96 }}>
                Matin
              </span>
              <span className="grow">Lumière douce</span>
            </div>
            <div className="row">
              <span className="time" style={{ width: 96 }}>
                Heure dorée
              </span>
              <span className="grow">À relever sur place</span>
            </div>
          </section>
          <section>
            <h2>Notes de repérage</h2>
            <p className="muted">Ce repérage est réutilisable pour tous vos mariages dans ce lieu.</p>
          </section>
        </div>
      </div>
    </div>
  );
}
