import { MqBack } from "@/components/studio/mq-back";
import { getWeddingSpace, listTimeline } from "@/server/data";

export default async function PlanningPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const space = await getWeddingSpace(id);
  const slots = await listTimeline(id, space.session.userId);
  return (
    <div className="mq-saison">
      <div className="wrap">
        <header className="top">
          <MqBack href={`/mariage/${id}`} label="Planning partagé" />
        </header>
        <div className="heading">
          <div>
            <h1>Planning partagé</h1>
            <p>Le déroulé vu par l&apos;équipe. Les budgets et les devis restent hors de cette vue.</p>
          </div>
        </div>
        {slots.map((slot) => (
          <div className="row" key={slot.id}>
            <span className="time">{slot.startsAt.slice(0, 5)}</span>
            <span className="grow">
              {slot.title}
              <small>{slot.place}</small>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
