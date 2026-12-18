"use client";

import { useEffect, useState, type FormEvent } from "react";
import { RingsMark } from "@/components/brand/logo";
import { daysUntil } from "@/lib/domain/next-actions";
import { draftInvoice, formatSiren, issuedCredit, InvoiceEditor, InvoicePreview, sirenDigits, type Bill } from "@/components/vendor/photographer-invoice";
import "./photographer-maquette.css";

type View = "accueil" | "mariages" | "fiche" | "messages" | "fil" | "profil" | "nouveau" | "inviter" | "document" | "facture" | "avoir" | "facture-pdf" | "avoir-pdf";

type Step = { label: string; done: boolean; detail: string };
type Doc = { label: string; status: string; done: boolean };
type Note = { them: boolean; from: string; when: string; text: string };
type Slot = { time: string; label: string };

type Wedding = {
  id: string;
  names: string;
  date: string;
  iso: string;
  place: string;
  city: string;
  next: string;
  photo: string;
  steps: Step[];
  docs: Doc[];
  day: Slot[];
  invite: boolean;
  total: string;
  deposit: string;
  balance: string;
  due: string;
  deliveryIso: string;
  delivery: string;
  gallery: string;
  unread: number;
  from: string;
  preview: string;
  thread: Note[];
};

const PAYMENT_HINT = "Montant indicatif, à régler directement au prestataire";

const WEDDINGS: Wedding[] = [
  {
    id: "lea",
    names: "Léa & Hugo",
    date: "24 avril 2027",
    iso: "2027-04-24",
    place: "Château de la Louvière",
    city: "Léognan",
    next: "Valider la liste de prises",
    photo: "/images/fond-ivoire-mariage.webp",
    steps: [
      { label: "Contrat signé", done: true, detail: "Le 2 décembre" },
      { label: "Acompte reçu", done: true, detail: "1 200 € notés" },
      { label: "Documents complets", done: false, detail: "Il manque la liste des proches" },
    ],
    docs: [
      { label: "Contrat", status: "Signé", done: true },
      { label: "Devis soirée", status: "Envoyé", done: true },
      { label: "Liste des prises", status: "À valider", done: false },
      { label: "Liste des proches", status: "Manquante", done: false },
    ],
    day: [
      { time: "14:00", label: "Préparatifs, suite parentale" },
      { time: "16:00", label: "Cérémonie au jardin des tilleuls" },
      { time: "19:30", label: "Portraits dans l'orangerie" },
      { time: "22:30", label: "Ouverture du bal" },
    ],
    invite: false,
    total: "3 000 €",
    deposit: "1 200 €",
    balance: "1 800 €",
    due: "24/04",
    deliveryIso: "2027-06-05",
    delivery: "5 juin 2027",
    gallery: "https://leaethugo.pixieset.com",
    unread: 2,
    from: "Hugo",
    preview: "On vous envoie la liste des proches cette semaine.",
    thread: [
      { them: true, from: "Léa", when: "hier", text: "Bonjour Bastien, est-ce que la cérémonie au jardin vous va pour la lumière de 16 h ?" },
      { them: false, from: "Vous", when: "hier", text: "Oui. Je serai là dès 14 h pour les préparatifs, puis les portraits dans l'orangerie." },
      { them: true, from: "Hugo", when: "ce matin", text: "Parfait. On vous envoie la liste des proches cette semaine." },
    ],
  },
  {
    id: "camille",
    names: "Camille & Léo",
    date: "12 juin 2027",
    iso: "2027-06-12",
    place: "Domaine des Glycines",
    city: "Bordeaux",
    next: "Envoyer le devis de la soirée",
    photo: "",
    steps: [
      { label: "Contrat signé", done: false, detail: "Devis à envoyer" },
      { label: "Acompte reçu", done: false, detail: "Rien de noté" },
      { label: "Documents complets", done: false, detail: "Dossier pas encore ouvert" },
    ],
    docs: [
      { label: "Devis soirée", status: "À envoyer", done: false },
      { label: "Contrat", status: "Pas envoyé", done: false },
      { label: "Liste des proches", status: "Manquante", done: false },
    ],
    day: [
      { time: "15:00", label: "Préparatifs" },
      { time: "17:00", label: "Cérémonie laïque" },
    ],
    invite: true,
    total: "2 400 €",
    deposit: "0 €",
    balance: "2 400 €",
    due: "12/06",
    deliveryIso: "2027-07-24",
    delivery: "24 juillet 2027",
    gallery: "https://camilleetleo.pixieset.com",
    unread: 1,
    from: "Camille",
    preview: "Pouvez-vous nous envoyer le devis de la soirée ?",
    thread: [
      { them: true, from: "Camille", when: "hier", text: "Pouvez-vous nous envoyer le devis de la soirée ?" },
    ],
  },
  {
    id: "ines",
    names: "Inès & Marc",
    date: "18 septembre 2027",
    iso: "2027-09-18",
    place: "Villa des Pins",
    city: "Arcachon",
    next: "Inviter le couple",
    photo: "/images/fond-coucher-mariage.webp",
    steps: [
      { label: "Contrat signé", done: false, detail: "Invitation pas envoyée" },
      { label: "Acompte reçu", done: false, detail: "Rien de noté" },
      { label: "Documents complets", done: false, detail: "En attente du couple" },
    ],
    docs: [
      { label: "Contrat", status: "Pas envoyé", done: false },
      { label: "Liste des proches", status: "Manquante", done: false },
    ],
    day: [
      { time: "16:30", label: "Cérémonie sur la dune" },
      { time: "19:00", label: "Portraits au coucher du soleil" },
    ],
    invite: true,
    total: "2 600 €",
    deposit: "0 €",
    balance: "2 600 €",
    due: "18/09",
    deliveryIso: "2027-10-30",
    delivery: "30 octobre 2027",
    gallery: "https://inesetmarc.pixieset.com",
    unread: 0,
    from: "",
    preview: "Pas encore de message.",
    thread: [],
  },
];

function parisToday() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

function countdownLabel(iso: string) {
  const days = daysUntil(iso, parisToday());
  if (days === null) return "Date à confirmer";
  if (days > 0) return `J-${days}`;
  if (days === 0) return "Jour J";
  return "Passé";
}

function deliveryLabel(iso: string) {
  const days = daysUntil(iso, parisToday());
  if (days === null || days < 0) return "Livraison passée";
  if (days === 0) return "Livraison aujourd'hui";
  return `Livraison dans ${days} jour${days > 1 ? "s" : ""}`;
}

function unreadLabel(count: number) {
  return `${count} non lu${count > 1 ? "s" : ""}`;
}

function stateLabel(done: boolean) {
  return done ? "✓ fait" : "○ à faire";
}

function balanceLabel(wedding: Wedding) {
  return `Solde : ${wedding.balance} avant le ${wedding.due}`;
}

export function PhotographerMaquette() {
  const [view, setView] = useState<View>("accueil");
  const [plus, setPlus] = useState(false);
  const [weddingId, setWeddingId] = useState("lea");
  const [signedOut, setSignedOut] = useState(false);
  const [invoice, setInvoice] = useState<Bill | null>(null);
  const [credit, setCredit] = useState<Bill | null>(null);
  const wedding = WEDDINGS.find((item) => item.id === weddingId) ?? WEDDINGS[0];

  function open(next: View, id?: string) {
    if (id) setWeddingId(id);
    setPlus(false);
    setView(next);
  }

  const sheet = view !== "accueil";

  useEffect(() => {
    if (view !== "fil") return;
    const node = document.querySelector(".photo-thread-layout");
    const viewport = window.visualViewport;
    if (!(node instanceof HTMLElement)) return;
    const apply = () => {
      const bar = document.querySelector(".photo-maquette-bar");
      const barVisible = bar instanceof HTMLElement && getComputedStyle(bar).display !== "none";
      const top = node.getBoundingClientRect().top;
      const floor = barVisible
        ? bar.getBoundingClientRect().top
        : (viewport?.offsetTop ?? 0) + (viewport?.height ?? window.innerHeight);
      node.style.maxHeight = `${Math.max(160, Math.round(floor - top - 12))}px`;
    };
    apply();
    viewport?.addEventListener("resize", apply);
    viewport?.addEventListener("scroll", apply);
    return () => {
      viewport?.removeEventListener("resize", apply);
      viewport?.removeEventListener("scroll", apply);
      node.style.maxHeight = "";
    };
  }, [view]);

  return (
    <div className="photo-maquette">
      <div className="photo-maquette-photo" aria-hidden="true" />
      <div className="photo-maquette-veil" aria-hidden="true" />
      <div className="photo-maquette-fade" aria-hidden="true" />
      <header className="photo-maquette-top">
        <span className="photo-maquette-brand">
          <RingsMark className="photo-maquette-rings" />
          <span>RINGLINK</span>
        </span>
        <span className="photo-maquette-avatar" aria-label="Bastien Sellier">BS</span>
      </header>

      <main className={sheet ? "photo-maquette-main is-sheet" : "photo-maquette-main"}>
        {view === "accueil" ? <Home onOpen={(id) => open("fiche", id)} /> : null}
        {view === "mariages" ? <WeddingList onOpen={(id) => open("fiche", id)} /> : null}
        {view === "fiche" ? (
          <WeddingFile
            wedding={wedding}
            onMessages={() => open("fil")}
            invoiceLabel={wedding.id === "lea" ? (invoice ? `Voir la facture ${invoice.number}` : "Créer la facture") : null}
            onInvoice={wedding.id === "lea" ? () => {
              if (!invoice) setInvoice(draftInvoice());
              open("facture");
            } : undefined}
          />
        ) : null}
        {view === "facture" && invoice ? (
          <InvoiceEditor
            bill={invoice}
            onChange={setInvoice}
            onIssue={() => setInvoice((current) => current ? { ...current, clientSiren: /^\d{9}$/.test(sirenDigits(current.clientSiren)) ? formatSiren(current.clientSiren) : current.clientSiren, status: "émise" } : current)}
            onCredit={invoice.status === "émise" ? () => {
              setCredit((current) => current ?? issuedCredit(invoice));
              open("avoir");
            } : undefined}
            onPreview={() => open("facture-pdf")}
            onBack={() => open("fiche", "lea")}
          />
        ) : null}
        {view === "avoir" && credit ? (
          <InvoiceEditor
            bill={credit}
            onChange={setCredit}
            onIssue={() => setCredit({ ...credit, status: "émise" })}
            onPreview={() => open("avoir-pdf")}
            onBack={() => open("facture")}
          />
        ) : null}
        {view === "facture-pdf" && invoice ? <InvoicePreview bill={invoice} onBack={() => open("facture")} /> : null}
        {view === "avoir-pdf" && credit ? <InvoicePreview bill={credit} onBack={() => open("avoir")} /> : null}
        {view === "messages" ? <MessageList onOpen={(id) => open("fil", id)} /> : null}
        {view === "fil" ? <Thread wedding={wedding} onBack={() => open("messages")} /> : null}
        {view === "profil" ? <Profile signedOut={signedOut} onSignOut={() => setSignedOut(true)} /> : null}
        {view === "nouveau" ? <NewWedding /> : null}
        {view === "inviter" ? <InviteCouple wedding={WEDDINGS.find((item) => item.id === "ines") ?? WEDDINGS[2]} /> : null}
        {view === "document" ? <SendDocument /> : null}
      </main>

      {plus ? <button type="button" className="photo-maquette-scrim" aria-label="Fermer" onClick={() => setPlus(false)} /> : null}
      {plus ? (
        <div className="photo-maquette-menu" role="dialog" aria-modal="true" aria-label="Ajouter">
          <ul>
            <li><button type="button" onClick={() => open("nouveau")}><Icon kind="plus" /><span><strong>Nouveau mariage</strong><small>Ouvrir un dossier fictif</small></span></button></li>
            <li><button type="button" onClick={() => open("inviter", "ines")}><Icon kind="invite" /><span><strong>Inviter le couple</strong><small>Inès & Marc · non invité</small></span></button></li>
            <li><button type="button" onClick={() => open("document")}><Icon kind="file" /><span><strong>Envoyer un document</strong><small>Contrat, devis, planning</small></span></button></li>
          </ul>
        </div>
      ) : null}

      <nav className="photo-maquette-bar" aria-label="Espace photographe">
        <button type="button" className={view === "accueil" ? "is-current" : ""} aria-current={view === "accueil" ? "page" : undefined} onClick={() => open("accueil")}><Icon kind="home" />Accueil</button>
        <button type="button" className={view === "mariages" || view === "fiche" || view.startsWith("facture") || view === "avoir" || view === "avoir-pdf" ? "is-current" : ""} aria-current={view === "mariages" || view === "fiche" || view.startsWith("facture") || view === "avoir" || view === "avoir-pdf" ? "page" : undefined} onClick={() => open("mariages")}><Icon kind="book" />Mariages</button>
        <button type="button" className={`photo-maquette-plus${plus ? " is-open" : ""}`} aria-expanded={plus} aria-label={plus ? "Fermer" : "Ajouter"} onClick={() => setPlus((value) => !value)}>+</button>
        <button type="button" className={view === "messages" || view === "fil" ? "is-current" : ""} aria-current={view === "messages" || view === "fil" ? "page" : undefined} onClick={() => open("messages")}><Icon kind="message" />Messages</button>
        <button type="button" className={view === "profil" ? "is-current" : ""} aria-current={view === "profil" ? "page" : undefined} onClick={() => open("profil")}><Icon kind="user" />Profil</button>
      </nav>
    </div>
  );
}

function Home({ onOpen }: { onOpen: (id: string) => void }) {
  const unread = WEDDINGS.reduce((sum, wedding) => sum + wedding.unread, 0);
  return (
    <>
      <p className="photo-maquette-hello">Bonjour</p>
      <h1>Bastien</h1>
      <p className="photo-maquette-lead">{WEDDINGS.length} mariages à venir · {unreadLabel(unread)}</p>
      <CardList compact onOpen={onOpen} />
    </>
  );
}

function WeddingList({ onOpen }: { onOpen: (id: string) => void }) {
  return (
    <>
      <p className="photo-maquette-kicker">Vos dossiers</p>
      <h1>Mariages</h1>
      <p className="photo-maquette-lead">{WEDDINGS.length} mariages à venir</p>
      <CardList compact onOpen={onOpen} />
    </>
  );
}

function CardList({ onOpen, compact = false }: { onOpen: (id: string) => void; compact?: boolean }) {
  return (
    <ul className={compact ? "photo-maquette-cards is-compact" : "photo-maquette-cards"}>
      {WEDDINGS.map((wedding) => (
        <li key={wedding.id}>
          <article className={wedding.photo ? "has-photo" : ""} style={wedding.photo ? ({ "--card-photo": `url(${wedding.photo})` } as React.CSSProperties) : undefined}>
            <p className="photo-maquette-count">{countdownLabel(wedding.iso)}</p>
            <div className="photo-maquette-title-row">
              <h2>{wedding.names}</h2>
              {wedding.unread > 0 ? <span className="photo-maquette-unread">{unreadLabel(wedding.unread)}</span> : null}
            </div>
            <p className="photo-maquette-meta">{wedding.date} · {wedding.place}</p>
            <p className="photo-maquette-meta">Livraison galerie · <time dateTime={wedding.deliveryIso}>{wedding.delivery}</time></p>
            <p className="photo-maquette-next"><span>Prochaine étape</span>{wedding.next}</p>
            <StepPills steps={wedding.steps} />
            <p className="photo-maquette-balance">{balanceLabel(wedding)}</p>
            <p className="photo-maquette-hint">{PAYMENT_HINT}</p>
            {wedding.invite ? (
              <button type="button" className="photo-maquette-invite" onClick={() => onOpen(wedding.id)}>Inviter le couple</button>
            ) : (
              <button type="button" className="photo-maquette-open" onClick={() => onOpen(wedding.id)}>Ouvrir le dossier</button>
            )}
          </article>
        </li>
      ))}
    </ul>
  );
}

function StepPills({ steps }: { steps: Step[] }) {
  return (
    <ul className="photo-maquette-pills">
      {steps.map((step) => (
        <li key={step.label} className={step.done ? "is-done" : ""}>{step.label} · {stateLabel(step.done)}</li>
      ))}
    </ul>
  );
}

function WeddingFile({ wedding, onMessages, onInvoice, invoiceLabel }: { wedding: Wedding; onMessages: () => void; onInvoice?: () => void; invoiceLabel?: string | null }) {
  const documentsDone = wedding.steps.find((step) => step.label === "Documents complets");
  return (
    <>
      <p className="photo-maquette-kicker">{wedding.date} · {countdownLabel(wedding.iso)}</p>
      <h1>{wedding.names}</h1>
      <p className="photo-maquette-lead">{wedding.place}, {wedding.city}</p>
      {onInvoice && invoiceLabel ? (
        <section>
          <h2>Devis accepté</h2>
          <ul className="photo-maquette-docs">
            <li><span>Reportage de la journée</span><em className="is-done">2 200 €</em></li>
            <li><span>Séance engagement</span><em className="is-done">400 €</em></li>
            <li><span>Album photo 30×30</span><em className="is-done">400 €</em></li>
            <li><span>Acompte déjà versé</span><em className="is-done">1 200 €</em></li>
          </ul>
          <button type="button" className="photo-maquette-invite" onClick={onInvoice}>{invoiceLabel}</button>
        </section>
      ) : null}
      <section>
        <h2>Règlement</h2>
        <ul className="photo-maquette-money">
          <li><span>Total</span><strong>{wedding.total}</strong></li>
          <li><span>Acompte noté</span><strong>{wedding.deposit}</strong></li>
          <li className="is-balance"><strong>{balanceLabel(wedding)}</strong></li>
        </ul>
        <p className="photo-maquette-hint">{PAYMENT_HINT}</p>
      </section>
      <section>
        <h2>Étapes</h2>
        <ul className="photo-maquette-steps">
          {wedding.steps.map((step) => (
            <li key={step.label} className={step.done ? "is-done" : ""}>
              <b>{step.done ? "✓" : "○"}</b>
              <span><strong>{step.label}</strong><small>{stateLabel(step.done)} · {step.detail}</small></span>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h2>Documents</h2>
        {documentsDone ? <p className="photo-maquette-hint">Documents complets · {stateLabel(documentsDone.done)}. {documentsDone.detail}.</p> : null}
        <ul className="photo-maquette-docs">
          {wedding.docs.map((doc) => (
            <li key={doc.label}><span>{doc.label}</span><em className={doc.done ? "is-done" : ""}>{doc.status}</em></li>
          ))}
        </ul>
      </section>
      <section>
        <h2>Planning du Jour J</h2>
        <ol className="photo-maquette-day">
          {wedding.day.map((slot) => (
            <li key={slot.time}><time>{slot.time}</time><span>{slot.label}</span></li>
          ))}
        </ol>
      </section>
      <section>
        <h2>Galerie</h2>
        <article className="photo-maquette-gallery-card">
          <span className="photo-maquette-cover" style={{ backgroundImage: `url(${wedding.photo || "/images/fond-ivoire-mariage.webp"})` }} />
          <div>
            <p className="photo-maquette-delivery">{deliveryLabel(wedding.deliveryIso)}</p>
            <p className="photo-maquette-meta">Livraison promise au contrat · <time dateTime={wedding.deliveryIso}>{wedding.delivery}</time></p>
            <a href={wedding.gallery} target="_blank" rel="noreferrer">{wedding.gallery.replace("https://", "")}</a>
          </div>
          <a className="photo-maquette-invite" href={wedding.gallery} target="_blank" rel="noreferrer">Ouvrir la galerie</a>
        </article>
      </section>
      <button type="button" className="photo-maquette-invite" onClick={onMessages}>Écrire à {wedding.names}</button>
    </>
  );
}

function MessageList({ onOpen }: { onOpen: (id: string) => void }) {
  const unread = WEDDINGS.reduce((sum, wedding) => sum + wedding.unread, 0);
  return (
    <>
      <p className="photo-maquette-kicker">Classées par mariage</p>
      <h1>Messages</h1>
      <p className="photo-maquette-lead">{unreadLabel(unread)}</p>
      <ul className="photo-maquette-convos">
        {WEDDINGS.map((wedding) => (
          <li key={wedding.id}>
            <button type="button" onClick={() => onOpen(wedding.id)}>
              <span className="photo-maquette-title-row">
                <strong>{wedding.names}</strong>
                {wedding.unread > 0 ? <span className="photo-maquette-unread">{unreadLabel(wedding.unread)}</span> : null}
              </span>
              <small>{wedding.place}</small>
              <p>{wedding.from ? `${wedding.from} · ${wedding.preview}` : wedding.preview}</p>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

function Thread({ wedding, onBack }: { wedding: Wedding; onBack: () => void }) {
  const [draft, setDraft] = useState("");
  const [sent, setSent] = useState<Note[]>([]);
  const notes = [...wedding.thread, ...sent];
  const ready = draft.trim().length > 0;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setSent((items) => [...items, { them: false, from: "Vous", when: "à l'instant", text }]);
    setDraft("");
  }

  return (
    <div className="photo-thread-layout">
      <div className="photo-thread-head">
        <button type="button" className="photo-maquette-back" onClick={onBack}>Toutes les conversations</button>
        <p className="photo-maquette-kicker">{wedding.place}</p>
        <h1>{wedding.names}</h1>
        <p className="photo-maquette-lead">{wedding.unread > 0 ? unreadLabel(wedding.unread) : "À jour"}</p>
      </div>
      {notes.length ? (
        <ul className="photo-maquette-thread">
          {notes.map((note) => (
            <li key={`${note.from}-${note.when}-${note.text}`} className={note.them ? "is-them" : ""}>
              <p>{note.text}</p>
              <time>{note.from} · {note.when}</time>
            </li>
          ))}
        </ul>
      ) : (
        <p className="photo-maquette-hint">Pas encore de message avec {wedding.names}.</p>
      )}
      <div className="photo-maquette-composer-dock">
        <form className="photo-maquette-composer" onSubmit={submit} noValidate>
          <label className="photo-maquette-sr" htmlFor="photo-maquette-draft">Message</label>
          <input id="photo-maquette-draft" value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Écrire un message" autoComplete="off" />
          <button type="submit" disabled={!ready}>Envoyer</button>
        </form>
        <p className="photo-maquette-hint">Le message reste dans cette conversation. Il n'est envoyé nulle part.</p>
      </div>
    </div>
  );
}

function NewWedding() {
  const [names, setNames] = useState("");
  const [date, setDate] = useState("");
  const [place, setPlace] = useState("");
  const [done, setDone] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!names.trim()) return;
    setDone(true);
  }

  return (
    <>
      <p className="photo-maquette-kicker">Maquette</p>
      <h1>Nouveau mariage</h1>
      <p className="photo-maquette-lead">Le dossier reste sur cet écran.</p>
      <form className="photo-maquette-form" onSubmit={submit} noValidate>
        <label>Prénoms du couple<input value={names} onChange={(event) => setNames(event.target.value)} placeholder="Camille & Léo" autoComplete="off" /></label>
        <label>Date<input value={date} onChange={(event) => setDate(event.target.value)} placeholder="12 juin 2027" autoComplete="off" /></label>
        <label>Lieu<input value={place} onChange={(event) => setPlace(event.target.value)} placeholder="Domaine des Glycines" autoComplete="off" /></label>
        <button type="submit" disabled={!names.trim() || done}>Créer le dossier</button>
      </form>
      <p className="photo-maquette-hint">Rien n'est enregistré. Aucune donnée ne quitte la maquette.</p>
      {done ? <p className="photo-maquette-status" role="status">Dossier fictif préparé{names.trim() ? ` pour ${names.trim()}` : ""}. Il n'a pas été créé.</p> : null}
    </>
  );
}

function InviteCouple({ wedding }: { wedding: Wedding }) {
  const [email, setEmail] = useState("");
  const [done, setDone] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!email.trim()) return;
    setDone(true);
  }

  return (
    <>
      <p className="photo-maquette-kicker">Maquette</p>
      <h1>Inviter le couple</h1>
      <p className="photo-maquette-lead">{wedding.names}</p>
      <p className="photo-maquette-badge">Non invité</p>
      <p className="photo-maquette-meta">{wedding.place}, {wedding.city} · {wedding.date}</p>
      <form className="photo-maquette-form" onSubmit={submit} noValidate>
        <label>E-mail du couple<input value={email} onChange={(event) => setEmail(event.target.value)} placeholder="couple@exemple.fr" autoComplete="off" /></label>
        <button type="submit" disabled={!email.trim() || done}>Préparer l'invitation</button>
      </form>
      <p className="photo-maquette-hint">Aucun e-mail n'est envoyé. L'invitation reste dans la maquette.</p>
      {done ? <p className="photo-maquette-status" role="status">Invitation préparée pour {wedding.names}. Rien n'a été envoyé.</p> : null}
    </>
  );
}

function SendDocument() {
  const [weddingId, setWeddingId] = useState("lea");
  const [kind, setKind] = useState("Contrat");
  const [title, setTitle] = useState("");
  const [done, setDone] = useState(false);
  const wedding = WEDDINGS.find((item) => item.id === weddingId) ?? WEDDINGS[0];

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim()) return;
    setDone(true);
  }

  return (
    <>
      <p className="photo-maquette-kicker">Maquette</p>
      <h1>Envoyer un document</h1>
      <p className="photo-maquette-lead">Aucun fichier ne part d'ici.</p>
      <form className="photo-maquette-form" onSubmit={submit} noValidate>
        <label>Mariage
          <select value={weddingId} onChange={(event) => setWeddingId(event.target.value)}>
            {WEDDINGS.map((item) => <option key={item.id} value={item.id}>{item.names}</option>)}
          </select>
        </label>
        <label>Type
          <select value={kind} onChange={(event) => setKind(event.target.value)}>
            <option>Contrat</option>
            <option>Devis</option>
            <option>Planning</option>
          </select>
        </label>
        <label>Nom du document<input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Liste des prises" autoComplete="off" /></label>
        <button type="submit" disabled={!title.trim() || done}>Déposer dans le dossier</button>
      </form>
      <p className="photo-maquette-hint">Aucun envoi réel. Le document n'est pas transmis à {wedding.names}.</p>
      {done ? <p className="photo-maquette-status" role="status">{kind} « {title.trim()} » préparé pour {wedding.names}. Rien n'a été envoyé.</p> : null}
    </>
  );
}

function Profile({ signedOut, onSignOut }: { signedOut: boolean; onSignOut: () => void }) {
  return (
    <>
      <p className="photo-maquette-kicker">Votre compte</p>
      <h1>Profil</h1>
      <section className="photo-maquette-identity">
        <span className="photo-maquette-portrait" aria-hidden="true">BS</span>
        <div>
          <h2>Bastien Sellier</h2>
          <p>Photographe</p>
          <p>Bordeaux</p>
        </div>
      </section>
      <section>
        <h2>Formule</h2>
        <ul className="photo-maquette-docs">
          <li><span>Pro (essai)</span><em className="is-done">En cours</em></li>
          <li><span>Fin de l'essai</span><em>22 décembre 2026</em></li>
        </ul>
      </section>
      <section>
        <h2>Galerie</h2>
        <p className="photo-maquette-meta">Le lien de votre galerie, distinct de celles des mariages.</p>
        <a className="photo-maquette-text-link" href="https://bastien.pixieset.com" target="_blank" rel="noreferrer">bastien.pixieset.com</a>
      </section>
      <button type="button" className="photo-maquette-open" onClick={onSignOut}>Se déconnecter</button>
      {signedOut ? <p className="photo-maquette-hint" role="status">Déconnexion fictive. La maquette reste ouverte, aucune session n'a été fermée.</p> : null}
    </>
  );
}

function Icon({ kind }: { kind: "home" | "book" | "message" | "user" | "plus" | "invite" | "file" }) {
  const path = kind === "home"
    ? "M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-5v-5H10v5H5a1 1 0 0 1-1-1z"
    : kind === "book"
      ? "M7 5.5h8.5A2.5 2.5 0 0 1 18 8v11H9.2A2.2 2.2 0 0 0 7 16.8zM7 5.5v11.3"
      : kind === "message"
        ? "M5 6.5h14v9H9l-4 3z"
        : kind === "user"
          ? "M12 12.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4zM6.2 19.2v-1.1A3.6 3.6 0 0 1 9.8 14.5h4.4a3.6 3.6 0 0 1 3.6 3.6v1.1"
          : kind === "plus"
            ? "M12 6.5v11M6.5 12h11"
            : kind === "invite"
              ? "M8.2 10.2a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2zM4.8 17.2v-.8A3.2 3.2 0 0 1 8 13.2h.5M16.2 8.2h4M18.2 6.2v4"
              : "M8 4.8h5.2L18 9.6v9.6H8zM13.2 4.8V9.6H18";
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={path} />
    </svg>
  );
}
