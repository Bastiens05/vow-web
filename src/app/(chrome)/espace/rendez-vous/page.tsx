import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import { cancelAppointment } from "@/server/actions/suite";
import { coupleFullNames, formatLongDate, todayIso, weddingTitle } from "@/lib/domain/format";
import { daysUntil, weddingCountdownLabel } from "@/lib/domain/next-actions";
import { createClient } from "@/lib/supabase/server";
import { listMyWeddings } from "@/server/data";
import { requireSession } from "@/server/session";
import { DeskTop } from "@/components/vendor/desk-chrome";
import { countUnreadAlerts } from "@/server/vendor-desk";

const WEEKDAYS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

function monthLabel(isoMonth: string): string {
  const [year, month] = isoMonth.split("-").map(Number);
  return new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(Date.UTC(year ?? 2027, (month ?? 1) - 1, 1)),
  );
}

function shiftMonth(isoMonth: string, delta: number): string {
  const [year, month] = isoMonth.split("-").map(Number);
  const date = new Date(Date.UTC(year ?? 2027, (month ?? 1) - 1 + delta, 1));
  return date.toISOString().slice(0, 7);
}

function monthDays(isoMonth: string): (string | null)[] {
  const [year, month] = isoMonth.split("-").map(Number);
  const first = new Date(Date.UTC(year ?? 2027, (month ?? 1) - 1, 1));
  const startPad = (first.getUTCDay() + 6) % 7;
  const days: (string | null)[] = Array.from({ length: startPad }, () => null);
  const cursor = new Date(first);
  while (cursor.getUTCMonth() === (month ?? 1) - 1) {
    days.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return days;
}

export default async function AppointmentsPage({ searchParams }: { searchParams: Promise<{ mois?: string }> }) {
  const session = await requireSession();
  if (!session.vendor) notFound();
  const requested = (await searchParams).mois;
  const month = requested && /^\d{4}-\d{2}$/.test(requested) ? requested : todayIso().slice(0, 7);
  const supabase = await createClient();
  const [appointments, weddings] = await Promise.all([
    supabase
      .from("appointments")
      .select("id, full_name, email, starts_at, status, note")
      .eq("vendor_id", session.vendor.id)
      .order("starts_at", { ascending: true }),
    listMyWeddings(session.userId),
  ]);
  const today = todayIso();
  const weddingRows = weddings.filter((wedding) => !wedding.is_demo && wedding.wedding_date);
  const upcoming = weddingRows
    .filter((wedding) => (wedding.wedding_date as string) >= today)
    .sort((a, b) => (a.wedding_date ?? "").localeCompare(b.wedding_date ?? ""))
    .slice(0, 5);
  const byDay = new Map<string, { href: string; label: string; kind: "wedding" | "appointment" }[]>();
  for (const wedding of weddingRows) {
    const day = wedding.wedding_date as string;
    const label =
      coupleFullNames(wedding.partner_one_name, wedding.partner_one_last_name, wedding.partner_two_name, wedding.partner_two_last_name) ||
      weddingTitle(wedding.partner_one_name, wedding.partner_two_name);
    const list = byDay.get(day) ?? [];
    list.push({ href: `/mariage/${wedding.id}`, label, kind: "wedding" });
    byDay.set(day, list);
  }
  for (const row of appointments.data ?? []) {
    if (row.status !== "confirmed") continue;
    const day = row.starts_at.slice(0, 10);
    const list = byDay.get(day) ?? [];
    list.push({ href: "/espace/rendez-vous", label: row.full_name, kind: "appointment" });
    byDay.set(day, list);
  }

  return (
    <div className="mqv mqv-agenda">
      <div className="mqv-shell">
        <DeskTop backHref="/espace" backLabel="Accueil" unread={await countUnreadAlerts(session.userId)} />
        <p className="mqv-kicker">Agenda</p>
        <h1 className="mqv-hello">Mariages et rendez-vous</h1>
        <div className="mqv-agenda-nav">
          <Link href={`/espace/rendez-vous?mois=${shiftMonth(month, -1)}`}>Mois précédent</Link>
          <strong>{monthLabel(month)}</strong>
          <Link href={`/espace/rendez-vous?mois=${shiftMonth(month, 1)}`}>Mois suivant</Link>
        </div>
        <div className="mqv-agenda-grid" role="grid" aria-label={monthLabel(month)}>
          {WEEKDAYS.map((day) => (
            <span key={day} className="mqv-agenda-dow">
              {day}
            </span>
          ))}
          {monthDays(month).map((day, index) => (
            <div key={day ?? `pad-${index}`} className={`mqv-agenda-day${day === today ? " is-today" : ""}`}>
              {day ? <span>{Number(day.slice(8))}</span> : null}
              {(day ? byDay.get(day) : undefined)?.map((item) => (
                <Link key={`${item.kind}-${item.label}`} className={item.kind === "wedding" ? "is-wedding" : "is-rdv"} href={item.href}>
                  {item.label}
                </Link>
              ))}
            </div>
          ))}
        </div>
        <section className="mqv-agenda-next" aria-labelledby="prochains-mariages">
          <h2 id="prochains-mariages">Prochains mariages</h2>
          {upcoming.length === 0 ? (
            <p className="mqv-agenda-empty">Aucun mariage à venir</p>
          ) : (
            <ul>
              {upcoming.map((wedding) => {
                const names =
                  coupleFullNames(
                    wedding.partner_one_name,
                    wedding.partner_one_last_name,
                    wedding.partner_two_name,
                    wedding.partner_two_last_name,
                  ) || weddingTitle(wedding.partner_one_name, wedding.partner_two_name);
                const venue = [wedding.venue_name, wedding.venue_city].filter(Boolean).join(" · ") || "Lieu à préciser";
                const countdown = weddingCountdownLabel(daysUntil(wedding.wedding_date, today));
                return (
                  <li key={wedding.id}>
                    <Link href={`/mariage/${wedding.id}`}>
                      <span>
                        <strong>{names}</strong>
                        <small>
                          {formatLongDate(wedding.wedding_date)} · {venue}
                        </small>
                      </span>
                      {countdown ? <em>{countdown}</em> : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
        <ul className="mqv-ledger-list">
          {(appointments.data ?? []).map((row) => (
            <li key={row.id}>
              <span>
                {row.full_name}
                <small>
                  {new Date(row.starts_at).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" })} ·{" "}
                  {row.status === "confirmed" ? "Confirmé" : "Annulé"}
                </small>
              </span>
              {row.status === "confirmed" && session.vendor?.user_id === session.userId ? (
                <form action={cancelAppointment}>
                  <input type="hidden" name="id" value={row.id} />
                  <Button type="submit" variant="secondary">
                    Annuler
                  </Button>
                </form>
              ) : null}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
