import type { Metadata } from "next";
import Link from "next/link";
import { MkBack, MkLegal } from "@/components/studio/mk-back";
import { formatLongDate, todayIso, weddingTitle } from "@/lib/domain/format";
import { partitionWeddings } from "@/lib/domain/access";
import { listMyWeddings } from "@/server/data";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "Ma saison" };

const MONTHS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];

function saturdays(year: number, month: number) {
  const days: string[] = [];
  const date = new Date(Date.UTC(year, month, 1));
  while (date.getUTCMonth() === month) {
    if (date.getUTCDay() === 6) days.push(date.toISOString().slice(0, 10));
    date.setUTCDate(date.getUTCDate() + 1);
  }
  return days;
}

export default async function SeasonPage() {
  const session = await requireSession();
  const weddings = (await listMyWeddings(session.userId)).filter((wedding) => !wedding.is_demo);
  const { upcoming } = partitionWeddings(
    weddings.map((wedding) => ({ ...wedding, weddingDate: wedding.wedding_date, isDemo: wedding.is_demo })),
    todayIso(),
  );
  const year = Number(todayIso().slice(0, 4)) + (todayIso().slice(5, 7) > "10" ? 1 : 0);
  const signed = new Set(upcoming.map((wedding) => wedding.wedding_date));
  const months = [3, 4, 5, 6, 7, 8, 9];
  const free = months.flatMap((month) => saturdays(year, month)).filter((day) => !signed.has(day));

  return (
    <div className="mk-page">
      <MkBack href="/espace" label="Accueil" />
      <h1>Ma saison</h1>
      <p className="mk-hero-num" style={{ marginTop: "1.6rem" }}>
        {upcoming.length}
      </p>
      <p>mariages en {year}</p>
      <p className="mk-muted">
        {upcoming.length} signés · {free.length} samedis libres d&apos;avril à octobre
      </p>
      {session.profile.role === "vendor" ? (
        <p style={{ marginTop: "1rem" }}>
          <Link href="/espace/mariages/nouveau" className="mk-btn">
            + Nouveau mariage
          </Link>
        </p>
      ) : null}
      <div className="mk-tabs">
        <span className="on">Calendrier</span>
        <Link href="/mariages?vue=liste">Mariages</Link>
        <Link href="/mariages?vue=reperages">Repérages</Link>
      </div>
      {months.map((month) => (
        <section key={month} style={{ marginTop: "1.2rem" }}>
          <p className="mk-muted">{MONTHS[month]}</p>
          <div className="mk-cal">
            <span />
            {saturdays(year, month).map((day) => {
              const wedding = upcoming.find((item) => item.wedding_date === day);
              return (
                <Link
                  key={day}
                  href={wedding ? `/mariage/${wedding.id}` : "/espace/mariages/nouveau"}
                  className={wedding ? "mk-day signed" : "mk-day"}
                >
                  {Number(day.slice(8))}
                  {wedding ? "" : <small>Libre</small>}
                </Link>
              );
            })}
          </div>
        </section>
      ))}
      <ul style={{ marginTop: "1.6rem", padding: 0, listStyle: "none" }}>
        {upcoming.map((wedding) => (
          <li key={wedding.id}>
            <Link href={`/mariage/${wedding.id}`} className="mk-line">
              <span style={{ flex: 1 }}>
                {weddingTitle(wedding.partner_one_name, wedding.partner_two_name)}
                <small className="mk-muted" style={{ display: "block" }}>
                  {formatLongDate(wedding.wedding_date)} · {wedding.venue_name || "Lieu à préciser"}
                </small>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <p style={{ marginTop: "1.2rem" }}>
        <Link href="/reglages#agenda">Synchroniser mon agenda</Link>
      </p>
      <MkLegal>
        Les disponibilités et lieux servent uniquement à organiser la saison. Les devis restent dans Dossiers. Export ICS
        disponible dans Réglages.
      </MkLegal>
    </div>
  );
}
