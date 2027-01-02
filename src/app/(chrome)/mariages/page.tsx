import type { Metadata } from "next";
import Link from "next/link";
import { MqBack } from "@/components/studio/mq-back";
import { todayIso, weddingTitle } from "@/lib/domain/format";
import { daysUntil } from "@/lib/domain/next-actions";
import { partitionWeddings } from "@/lib/domain/access";
import { seasonWeddingLabel, seasonWeddingTone } from "@/lib/domain/season-status";
import { createClient } from "@/lib/supabase/server";
import { listMyWeddings } from "@/server/data";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "Ma saison" };

const MONTHS = ["", "Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre"];
const SHORT = ["", "janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct."];

function countdownLabel(weddingDate: string | null): string | null {
  const days = daysUntil(weddingDate, todayIso());
  if (days === null) return null;
  if (days === 0) return "aujourd'hui";
  if (days < 0) return "passé";
  if (days === 1) return "dans 1 jour";
  return `dans ${days} jours`;
}

function saturdays(year: number, month: number) {
  const days: string[] = [];
  const date = new Date(Date.UTC(year, month - 1, 1));
  while (date.getUTCMonth() === month - 1) {
    if (date.getUTCDay() === 6) days.push(date.toISOString().slice(0, 10));
    date.setUTCDate(date.getUTCDate() + 1);
  }
  return days;
}

export default async function SeasonPage({ searchParams }: { searchParams: Promise<{ vue?: string }> }) {
  const session = await requireSession();
  const vue = (await searchParams).vue;
  const weddings = (await listMyWeddings(session.userId)).filter((wedding) => !wedding.is_demo);
  const { upcoming } = partitionWeddings(
    weddings.map((wedding) => ({ ...wedding, weddingDate: wedding.wedding_date, isDemo: wedding.is_demo })),
    todayIso(),
  );
  const year = Number(todayIso().slice(0, 4)) + (todayIso().slice(5, 7) > "10" ? 1 : 0);
  const months = [4, 5, 6, 7, 8, 9, 10];
  const dated = weddings.filter((wedding) => Boolean(wedding.wedding_date));
  const undated = weddings.filter((wedding) => !wedding.wedding_date);
  const signed = new Map(dated.map((wedding) => [wedding.wedding_date as string, wedding]));
  const free = months.flatMap((month) => saturdays(year, month)).filter((day) => !signed.has(day));
  const supabase = await createClient();
  const weddingIds = weddings.map((wedding) => wedding.id);
  const { data: quotes } = weddingIds.length
    ? await supabase.from("quotes").select("wedding_id, status").in("wedding_id", weddingIds)
    : { data: [] };
  const statusesByWedding = new Map<string, string[]>();
  for (const quote of quotes ?? []) {
    const list = statusesByWedding.get(quote.wedding_id) ?? [];
    list.push(quote.status);
    statusesByWedding.set(quote.wedding_id, list);
  }
  const signedCount = upcoming.filter((wedding) => seasonWeddingLabel(statusesByWedding.get(wedding.id) ?? []) === "Signé").length;

  return (
    <div className="mq-saison">
      <div className="wrap">
        <header className="top">
          <MqBack href="/espace" label="Ma saison" />
        </header>
        {vue === "reperages" ? (
          <main>
            <div className="heading">
              <div>
                <h1>Repérages</h1>
                <p>Lieux déjà visités, réutilisables pour la saison.</p>
              </div>
            </div>
            {upcoming.map((wedding) => (
              <Link key={wedding.id} className="row" href={`/mariage/${wedding.id}/reperage`}>
                <span className="grow">
                  {wedding.venue_name || "Lieu à préciser"}
                  <small>{weddingTitle(wedding.partner_one_name, wedding.partner_two_name)}</small>
                </span>
                <span className="end">›</span>
              </Link>
            ))}
          </main>
        ) : vue === "liste" ? (
          <main>
            <div className="heading">
              <div>
                <h1>Mariages</h1>
                <p>Saison {year}</p>
              </div>
              <Link className="btn primary" href="/espace/mariages/nouveau">
                + Nouveau mariage
              </Link>
            </div>
            <div className="tabrow">
              <nav className="tabs">
                <Link href="/mariages">Calendrier</Link>
                <Link className="on" href="/mariages?vue=liste">
                  Mariages
                </Link>
                <Link href="/mariages?vue=reperages">Repérages</Link>
              </nav>
            </div>
            {[...dated, ...undated].map((wedding) => {
              const label = seasonWeddingLabel(statusesByWedding.get(wedding.id) ?? []);
              return (
              <Link key={wedding.id} className="row" href={`/mariage/${wedding.id}`}>
                <span className="time" style={{ width: 90 }}>
                  {wedding.wedding_date ? `${wedding.wedding_date.slice(8)} ${SHORT[Number(wedding.wedding_date.slice(5, 7))]}` : "Date à fixer"}
                </span>
                <span className="grow">
                  {weddingTitle(wedding.partner_one_name, wedding.partner_two_name)}
                  <small>
                    {[wedding.venue_name || "Lieu à préciser", countdownLabel(wedding.wedding_date)].filter(Boolean).join(" · ")}
                  </small>
                </span>
                <span className="end">{label} ›</span>
              </Link>
              );
            })}
          </main>
        ) : (
          <main>
            <section className="hero">
              <h1>
                {upcoming.length}{" "}
                <small>
                  {upcoming.length > 1 ? "mariages" : "mariage"} en {year}
                </small>
              </h1>
              <div className="counts">
                {signedCount} {signedCount > 1 ? "signés" : "signé"} · {free.length} samedis libres d&apos;avril à octobre
              </div>
              {session.profile.role === "vendor" ? (
                <Link className="btn primary" href="/espace/mariages/nouveau">
                  + Nouveau mariage
                </Link>
              ) : null}
            </section>
            <div className="free">
              <span>{free.length} samedis libres d&apos;avril à octobre</span>
              {free.slice(0, 3).map((day) => (
                <Link key={day} href="/espace/mariages/nouveau">
                  {Number(day.slice(8))} {SHORT[Number(day.slice(5, 7))]}
                </Link>
              ))}
            </div>
            <div className="tabrow">
              <nav className="tabs" aria-label="Ma saison">
                <Link className="on" href="/mariages">
                  Calendrier
                </Link>
                <Link href="/mariages?vue=liste">Mariages</Link>
                <Link href="/mariages?vue=reperages">Repérages</Link>
              </nav>
              <Link className="plain" href="/reglages?v=agenda">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <rect x="3" y="5" width="18" height="16" rx="2" />
                  <path d="M7 3v4M17 3v4M3 11h18" />
                </svg>
                Synchroniser mon agenda
              </Link>
            </div>
            <div className="calendar">
              {months.map((month) => (
                <section className="month" key={month}>
                  <h2>
                    <span className="long">{MONTHS[month]}</span>
                    <span className="short">{SHORT[month]}</span>
                  </h2>
                  {saturdays(year, month).map((day) => {
                    const wedding = signed.get(day);
                    const label = wedding ? weddingTitle(wedding.partner_one_name, wedding.partner_two_name) : "Libre";
                    const statuses = wedding ? (statusesByWedding.get(wedding.id) ?? []) : [];
                    const statusLabel = wedding ? seasonWeddingLabel(statuses) : "Libre";
                    const tone = wedding ? seasonWeddingTone(statuses) : "prospect";
                    return wedding ? (
                      <Link key={day} className={`daycell ${tone}`} href={`/mariage/${wedding.id}`} title={`${label} · ${statusLabel}`}>
                        <span className="num">{Number(day.slice(8))}</span>
                        <span className="who">{label}</span>
                      </Link>
                    ) : (
                      <Link key={day} className="daycell free-day" href="/espace/mariages/nouveau">
                        <span className="num">{Number(day.slice(8))}</span>
                        <span className="who">Libre</span>
                      </Link>
                    );
                  })}
                </section>
              ))}
            </div>
            {dated.filter((wedding) => !months.includes(Number(wedding.wedding_date?.slice(5, 7))) || new Date(`${wedding.wedding_date}T00:00:00Z`).getUTCDay() !== 6).length > 0 ? (
              <div className="calendar-extra">
                <h2>Autres dates</h2>
                {dated
                  .filter((wedding) => !months.includes(Number(wedding.wedding_date?.slice(5, 7))) || new Date(`${wedding.wedding_date}T00:00:00Z`).getUTCDay() !== 6)
                  .map((wedding) => (
                    <Link key={wedding.id} className="row" href={`/mariage/${wedding.id}`}>
                      <span className="grow">
                        {weddingTitle(wedding.partner_one_name, wedding.partner_two_name)}
                        <small>{[wedding.wedding_date, countdownLabel(wedding.wedding_date)].filter(Boolean).join(" · ")}</small>
                      </span>
                    </Link>
                  ))}
              </div>
            ) : null}
            {undated.length > 0 ? (
              <div className="calendar-extra">
                <h2>Date à fixer</h2>
                {undated.map((wedding) => (
                  <Link key={wedding.id} className="row" href={`/mariage/${wedding.id}`}>
                    <span className="grow">{weddingTitle(wedding.partner_one_name, wedding.partner_two_name)}</span>
                  </Link>
                ))}
              </div>
            ) : null}
            <div className="legend">
              <span>
                <i className="l-signed" />
                Signé
              </span>
              <span>
                <i className="l-option" />
                Option posée
              </span>
              <span>
                <i className="l-prospect" />
                Prospect
              </span>
              <span>
                <i className="l-free" />
                Date libre
              </span>
            </div>
            <Link className="plain mobile-sync" href="/reglages?v=agenda">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <rect x="3" y="5" width="18" height="16" rx="2" />
                <path d="M7 3v4M17 3v4M3 11h18" />
              </svg>
              Synchroniser mon agenda
            </Link>
          </main>
        )}
      </div>
    </div>
  );
}
