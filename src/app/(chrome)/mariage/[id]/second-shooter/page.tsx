import { MqBack } from "@/components/studio/mq-back";
import { formatEuros } from "@/lib/domain/money";
import { formatLongDate, weddingTitle } from "@/lib/domain/format";
import { createClient } from "@/lib/supabase/server";
import { getWeddingSpace, listTimeline } from "@/server/data";
import { tradeFromVendor } from "@/trades";

export default async function SecondShooterPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const space = await getWeddingSpace(id);
  const trade = tradeFromVendor(space.session.vendor);
  const supabase = await createClient();
  const slots = await listTimeline(id, space.session.userId);
  const vendorId = space.session.vendor?.id;
  const { data: assignments } = vendorId
    ? await supabase.from("crew_assignments").select("member_id, role, planned_minutes").eq("wedding_id", id)
    : { data: [] };
  const memberIds = (assignments ?? []).map((row) => row.member_id);
  const { data: members } = memberIds.length
    ? await supabase.from("crew_members").select("id, name, role, phone, rate_cents").in("id", memberIds)
    : { data: [] };
  const shooter = (members ?? [])[0] ?? null;
  const assignment = (assignments ?? []).find((row) => row.member_id === shooter?.id);
  const start = slots[0]?.startsAt?.slice(0, 5) ?? null;
  const end = slots.at(-1)?.startsAt?.slice(0, 5) ?? null;
  const hours =
    start && end
      ? `${start.replace(":", " h ").replace(" h 00", " h")} – ${end.replace(":", " h ").replace(" h 00", " h")}`
      : assignment?.planned_minutes
        ? `${Math.round(assignment.planned_minutes / 60)} h prévues`
        : "Horaires à confirmer";

  return (
    <div className="mq-saison">
      <div className="wrap">
        <header className="top">
          <MqBack href={`/mariage/${id}`} label={trade.labels.crewMember} />
        </header>
        <div className="heading">
          <div>
            <h1>{shooter?.name || trade.labels.crewMember}</h1>
            <p>
              {trade.labels.crewMember} · {weddingTitle(space.wedding.partner_one_name, space.wedding.partner_two_name)} ·{" "}
              {formatLongDate(space.wedding.wedding_date)}
            </p>
          </div>
        </div>
        <div className="two">
          <div>
            <p className="muted">{trade.labels.subcontractLine}</p>
            <p style={{ fontSize: 42, fontWeight: 300, margin: "8px 0" }}>{hours}</p>
            <p className="muted">
              {space.wedding.venue_name || "Lieu à préciser"}
              {space.wedding.venue_city ? `, ${space.wedding.venue_city}` : ""}
            </p>
          </div>
          <div>
            <p className="muted">Rémunération convenue</p>
            <p style={{ fontSize: 42, fontWeight: 300, margin: "8px 0" }}>
              {shooter?.rate_cents ? formatEuros(shooter.rate_cents) : "À convenir"}
            </p>
          </div>
        </div>
        <section style={{ marginTop: 28 }}>
          <h2>Mission</h2>
          {slots.length === 0 ? <p className="muted">Le déroulé précisera les horaires de mission.</p> : null}
          {slots.map((slot) => (
            <div className="row" key={slot.id}>
              <span className="time">{slot.startsAt.slice(0, 5).replace(":", " h ")}</span>
              <span className="grow">{slot.title}</span>
            </div>
          ))}
        </section>
        <section style={{ marginTop: 28 }}>
          <h2>Contrat de sous-traitance et facture</h2>
          <div className="row">
            <span className="grow">
              Attestation URSSAF
              <small>Obligatoire dès 5 000 €. TVA non applicable, art. L.233-3 du CIBS. Rappel à 6 mois. Rien n&apos;est transmis automatiquement.</small>
            </span>
          </div>
          <div className="row">
            <span className="grow">
              Contrat de sous-traitance
              <small>{trade.labels.crewRights}</small>
            </span>
          </div>
        </section>
        <p className="fine">
          Les coordonnées servent uniquement à organiser ce mariage. Informez les personnes concernées : elles peuvent demander
          l&apos;accès, la rectification ou la suppression de leurs données.
        </p>
      </div>
    </div>
  );
}
