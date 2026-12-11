"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { sendMessage } from "@/server/actions/space";
import type { MessageView } from "@/server/data";
import "./couple-thread.css";

export type ThreadPhoto = { url: string; at: string };
export type ThreadQuote = { id: string; title: string; amount: string; status: string };
export type ThreadFile = { id: string; name: string; href: string };

export function CoupleThread({
  weddingId,
  vendorUserId,
  trade,
  name,
  initials,
  logoUrl,
  confirmed,
  phone,
  email,
  messages,
  photos,
  quotes,
  files,
}: {
  weddingId: string;
  vendorUserId: string;
  trade: string;
  name: string;
  initials: string;
  logoUrl: string | null;
  confirmed: boolean;
  phone: string;
  email: string;
  messages: MessageView[];
  photos: ThreadPhoto[];
  quotes: ThreadQuote[];
  files: ThreadFile[];
}) {
  const [tab, setTab] = useState<"discussion" | "infos">("discussion");
  const [state, action, pending] = useActionState(sendMessage.bind(null, weddingId, vendorUserId), {});
  const days = groupDays(messages, photos);

  return (
    <div className="couple-thread">
      <header className="couple-thread-top">
        <Link href={`/mariage/${weddingId}/jour-j`} aria-label="Retour au Jour J">←</Link>
        <p>{trade}</p>
      </header>
      <div className="couple-thread-id">
        {logoUrl ? <img src={logoUrl} alt="" /> : <span>{initials}</span>}
        <h1>{name}</h1>
        <p>{trade}</p>
        {confirmed ? <p className="couple-thread-badge">Prestataire confirmé</p> : null}
      </div>
      <div className="couple-thread-tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === "discussion"} onClick={() => setTab("discussion")}>Discussion</button>
        <button type="button" role="tab" aria-selected={tab === "infos"} onClick={() => setTab("infos")}>Infos & contrat</button>
      </div>
      {tab === "discussion" ? (
        <div className="couple-thread-chat">
          {days.length === 0 ? <p className="couple-thread-empty">Écrivez le premier message.</p> : null}
          {days.map((day) => (
            <section key={day.label}>
              <p className="couple-thread-day">{day.label}</p>
              {day.messages.map((message) => (
                <article key={message.id} className={message.mine ? "is-mine" : "is-theirs"}>
                  <p>{message.body}</p>
                  <time>{clockLabel(message.createdAt)}</time>
                </article>
              ))}
              {day.photos.length > 0 ? (
                <div className="couple-thread-photos">
                  {day.photos.slice(0, 3).map((photo) => (
                    <img key={photo.url} src={photo.url} alt="" />
                  ))}
                  {day.photos.length > 3 ? <button type="button" onClick={() => setTab("infos")}>+{day.photos.length - 3}</button> : null}
                </div>
              ) : null}
            </section>
          ))}
          {state.error ? <p>{state.error}</p> : null}
          <form action={action} className="couple-thread-compose">
            <label className="sr-only" htmlFor="fil">Message</label>
            <input id="fil" name="body" required placeholder="Écrire un message" disabled={pending} />
            <button type="submit" disabled={pending} aria-label="Envoyer">↑</button>
          </form>
        </div>
      ) : (
        <div className="couple-thread-info">
          <h2>Coordonnées</h2>
          {phone ? <a href={`tel:${phone}`}>{phone}</a> : null}
          {email ? <a href={`mailto:${email}`}>{email}</a> : null}
          {!phone && !email ? <p>Aucune coordonnée pour l&apos;instant.</p> : null}
          <h2>Devis</h2>
          {quotes.length === 0 ? <p>Aucun devis pour l&apos;instant.</p> : null}
          <ul>
            {quotes.map((quote) => (
              <li key={quote.id}>{quote.title} · {quote.amount} · {quote.status}</li>
            ))}
          </ul>
          <h2>Documents</h2>
          {files.length === 0 ? <p>Aucun document pour l&apos;instant.</p> : null}
          <ul>
            {files.map((file) => (
              <li key={file.id}><a href={file.href}>{file.name}</a></li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function clockLabel(iso: string) {
  return new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(iso));
}

function dayKey(iso: string) {
  return new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));
}

function dayTitle(iso: string) {
  const label = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", weekday: "long", day: "numeric", month: "long" }).format(new Date(iso));
  return label.charAt(0).toUpperCase() + label.slice(1);
}

function groupDays(messages: MessageView[], photos: ThreadPhoto[]) {
  const order: string[] = [];
  const buckets = new Map<string, { label: string; messages: MessageView[]; photos: ThreadPhoto[] }>();
  const ensure = (iso: string) => {
    const key = dayKey(iso);
    if (!buckets.has(key)) {
      order.push(key);
      buckets.set(key, { label: dayTitle(iso), messages: [], photos: [] });
    }
    return buckets.get(key)!;
  };
  for (const message of messages) ensure(message.createdAt).messages.push(message);
  for (const photo of photos) ensure(photo.at).photos.push(photo);
  return order.map((key) => buckets.get(key)!);
}
