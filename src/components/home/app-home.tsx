"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  Camera,
  CircleHelp,
  Clock,
  Folder,
  LayoutGrid,
  ListChecks,
  MapPin,
  MessageCircle,
  Music,
  Sparkles,
  Users,
  UtensilsCrossed,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { HomeApp, HomeAppId } from "@/lib/domain/home-apps";
import { countdownLabel } from "@/lib/domain/next-actions";
import type { HomeQuick } from "@/server/home-quick";
import { addGuest } from "@/server/actions/sheets";
import { sendMessage } from "@/server/actions/space";
import { toggleShot } from "@/server/actions/shots";
import { assignSeat } from "@/server/actions/suite";

const ICONS: Record<HomeAppId, LucideIcon> = {
  guests: Users,
  seating: LayoutGrid,
  diets: UtensilsCrossed,
  budget: Wallet,
  planning: ListChecks,
  day: Clock,
  music: Music,
  places: MapPin,
  documents: Folder,
  questions: CircleHelp,
  shots: Camera,
  beauty: Sparkles,
  messages: MessageCircle,
  vendors: Users,
};

const emptyQuick: HomeQuick = {
  nextMoment: null,
  reply: null,
  shot: null,
  guest: null,
  tables: [],
  document: null,
  canAddGuest: false,
  canSeat: false,
  canToggleShot: false,
};

export function AppHomeSkeleton() {
  return (
    <div aria-busy="true" aria-label="Chargement de l'accueil" className="w-full">
      <div className="h-52 rounded-[28px] bg-ink/10 motion-safe:animate-pulse lg:h-72" />
      <div className="mt-10 grid grid-cols-3 gap-y-8 sm:grid-cols-4 lg:mt-16 lg:grid-cols-6">
        {Array.from({ length: 8 }, (_, index) => (
          <div key={index} className="mx-auto h-[4.5rem] w-[4.5rem] rounded-[22px] bg-ink/10 motion-safe:animate-pulse lg:h-[7.5rem] lg:w-[7.5rem]" />
        ))}
      </div>
    </div>
  );
}

export function AppHome({
  weddingId,
  days,
  next,
  weather,
  apps,
  quick = emptyQuick,
}: {
  weddingId: string;
  days: number | null;
  next: { label: string; href: string } | null;
  weather: string | null;
  apps: HomeApp[];
  quick?: HomeQuick;
}) {
  const [shotDone, setShotDone] = useState(false);
  const [shotNote, setShotNote] = useState("");
  const moment = quick.nextMoment;
  return (
    <div className="w-full pb-[calc(7.25rem+env(safe-area-inset-bottom,0px))] md:pb-0">
      <section aria-label="Aujourd'hui" className="rounded-[28px] bg-[#121110] px-6 pb-8 pt-6 text-[#f7f3ec] lg:flex lg:items-end lg:justify-between lg:gap-16 lg:rounded-[32px] lg:px-12 lg:py-14">
        <div className="min-w-0">
          <p className="text-xs uppercase tracking-[0.18em] text-[#d9d4cc] lg:text-sm">Jour J</p>
          <p className="mt-3 text-6xl font-semibold tracking-tight tabular-nums sm:text-7xl lg:text-8xl">{countdownLabel(days)}</p>
        </div>
        <div className="mt-4 min-w-0 lg:mt-0 lg:max-w-md lg:pb-1">
        {moment ? (
          <p className="text-xl font-medium lg:text-2xl">
            Prochain moment · {moment.time} {moment.title}
          </p>
        ) : (
          <p className="text-lg text-[#d9d4cc]">Le déroulé n&apos;a pas encore de moment.</p>
        )}
        {next ? (
          <Link
            href={next.href}
            className="mt-6 inline-flex min-h-11 items-center rounded-full bg-white/15 px-5 text-base font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f7f3ec]"
          >
            {next.label}
          </Link>
        ) : null}
        <div className="mt-4 flex flex-col gap-2">
          {quick.canToggleShot && quick.shot && !shotDone ? (
            <button
              type="button"
              className="inline-flex min-h-11 items-center gap-3 text-left text-base focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f7f3ec]"
              onClick={() => {
                const shot = quick.shot;
                if (!shot) return;
                setShotDone(true);
                setShotNote(`${shot.title} est cochée.`);
                void toggleShot(weddingId, shot.id, true).then((result) => {
                  if (result.error) {
                    setShotDone(false);
                    setShotNote(result.error);
                  }
                });
              }}
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full border border-[#f7f3ec]" aria-hidden />
              Cocher {quick.shot.title}
            </button>
          ) : null}
          {quick.document ? (
            <a
              href={`/api/documents/${quick.document.id}`}
              className="inline-flex min-h-11 items-center text-base underline decoration-[#d9d4cc] underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f7f3ec]"
            >
              Ouvrir {quick.document.name}
            </a>
          ) : null}
        </div>
        <p className="sr-only" aria-live="polite">
          {shotNote}
        </p>
        {weather ? <p className="mt-4 text-base text-[#d9d4cc]">{weather}</p> : null}
        </div>
      </section>
      <AppGrid weddingId={weddingId} apps={apps} quick={quick} />
    </div>
  );
}

function AppGrid({ weddingId, apps, quick }: { weddingId: string; apps: HomeApp[]; quick: HomeQuick }) {
  const [focusIndex, setFocusIndex] = useState(0);
  const [sheet, setSheet] = useState<HomeAppId | null>(null);
  const list = useRef<HTMLUListElement>(null);
  const [columns, setColumns] = useState(3);
  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const wide = window.matchMedia("(min-width: 1024px)");
    const mid = window.matchMedia("(min-width: 640px)");
    const apply = () => setColumns(wide.matches ? 6 : mid.matches ? 4 : 3);
    apply();
    wide.addEventListener("change", apply);
    mid.addEventListener("change", apply);
    return () => {
      wide.removeEventListener("change", apply);
      mid.removeEventListener("change", apply);
    };
  }, []);
  useEffect(() => {
    const current = document.activeElement;
    if (!list.current || !current || !list.current.contains(current)) return;
    list.current.querySelectorAll("a")[focusIndex]?.focus();
  }, [focusIndex]);
  if (apps.length === 0) {
    return <p className="mt-10 text-center text-base text-muted">Aucune app pour ce métier.</p>;
  }
  return (
    <>
      <ul
        ref={list}
        aria-label="Apps"
        className="mt-10 grid grid-cols-3 gap-x-2 gap-y-8 sm:grid-cols-4 lg:mt-16 lg:grid-cols-6 lg:gap-x-6 lg:gap-y-12"
        onKeyDown={(event) => {
          const last = apps.length - 1;
          if (event.key === "ArrowRight") setFocusIndex((index) => Math.min(last, index + 1));
          if (event.key === "ArrowLeft") setFocusIndex((index) => Math.max(0, index - 1));
          if (event.key === "ArrowDown") setFocusIndex((index) => Math.min(last, index + columns));
          if (event.key === "ArrowUp") {
            event.preventDefault();
            setFocusIndex((index) => Math.max(0, index - columns));
          }
        }}
      >
        {apps.map((app, index) => (
          <li key={app.id}>
            <AppTile
              app={app}
              focused={index === focusIndex}
              onFocus={() => setFocusIndex(index)}
              onQuick={() => setSheet(app.id)}
            />
          </li>
        ))}
      </ul>
      <p id="app-quick-hint" className="mt-6 text-center text-sm text-muted">
        Un toucher ouvre l&apos;app. Le bouton …, ou Majuscule et Entrée, ouvre les actions rapides.
      </p>
      {sheet ? <QuickSheet weddingId={weddingId} appId={sheet} quick={quick} onClose={() => setSheet(null)} /> : null}
    </>
  );
}

function AppTile({
  app,
  focused,
  onFocus,
  onQuick,
}: {
  app: HomeApp;
  focused: boolean;
  onFocus: () => void;
  onQuick: () => void;
}) {
  const Icon = ICONS[app.id];
  const startY = useRef(0);
  const timer = useRef<number | null>(null);
  const held = useRef(false);
  const label = app.badge > 0 ? `${app.label}, ${app.badge} en attente` : app.label;
  function clearHold() {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = null;
  }
  return (
    <div className="flex flex-col items-center">
    <Link
      href={app.href}
      aria-label={label}
      aria-describedby="app-quick-hint"
      tabIndex={focused ? 0 : -1}
      onFocus={onFocus}
      className="flex min-h-11 flex-col items-center gap-2 rounded-2xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
      onMouseDown={() => {
        held.current = false;
        clearHold();
        timer.current = window.setTimeout(() => {
          held.current = true;
          onQuick();
        }, 450);
      }}
      onPointerDown={(event) => {
        startY.current = event.clientY;
        held.current = false;
        clearHold();
        timer.current = window.setTimeout(() => {
          held.current = true;
          onQuick();
        }, 450);
      }}
      onPointerUp={(event) => {
        clearHold();
        if (startY.current - event.clientY > 28) {
          held.current = true;
          onQuick();
        }
      }}
      onPointerCancel={clearHold}
      onContextMenu={(event) => {
        event.preventDefault();
        onQuick();
      }}
      onClick={(event) => {
        if (held.current) {
          event.preventDefault();
          held.current = false;
        }
      }}
      onKeyDown={(event) => {
        if (event.key === "ContextMenu" || (event.key === "Enter" && event.shiftKey)) {
          event.preventDefault();
          onQuick();
        }
      }}
    >
      <span className="relative flex h-[4.5rem] w-[4.5rem] items-center justify-center rounded-[22px] bg-paper text-ink shadow-[var(--vow-shadow)] lg:h-[7.5rem] lg:w-[7.5rem] lg:rounded-[28px]">
        <Icon className="h-7 w-7 lg:h-12 lg:w-12" strokeWidth={1.5} aria-hidden />
        {app.badge > 0 ? (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1 text-[11px] font-medium text-ivory">
            {app.badge > 9 ? "9+" : app.badge}
          </span>
        ) : null}
      </span>
      <span className="max-w-[5.5rem] text-center text-[13px] leading-4 text-ink lg:max-w-[7.5rem] lg:text-[15px] lg:leading-5">{app.label}</span>
    </Link>
    <button
      type="button"
      aria-label={`Actions rapides pour ${app.label}`}
      aria-haspopup="dialog"
      aria-keyshortcuts="Shift+Enter"
      className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full text-lg text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      onClick={onQuick}
    >
      …
    </button>
    </div>
  );
}

function QuickSheet({
  weddingId,
  appId,
  quick,
  onClose,
}: {
  weddingId: string;
  appId: HomeAppId;
  quick: HomeQuick;
  onClose: () => void;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  useEffect(() => {
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const node = panel.current?.querySelector<HTMLElement>("input, textarea, a, button");
    node?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
      if (event.key !== "Tab" || !panel.current) return;
      const items = [...panel.current.querySelectorAll<HTMLElement>("a, button, input, textarea")].filter((node) => !node.hasAttribute("disabled"));
      const first = items[0];
      const last = items[items.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      opener.current?.focus();
    };
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center" role="presentation">
      <button type="button" tabIndex={-1} className="absolute inset-0" aria-label="Fermer" onClick={onClose} />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-title"
        className="relative z-10 w-full max-w-md rounded-t-3xl bg-paper p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-[var(--vow-shadow)] sm:rounded-3xl"
      >
        <h2 id="quick-title" className="text-xl font-semibold">
          {titleFor(appId)}
        </h2>
        <div className="mt-4">
          <QuickBody weddingId={weddingId} appId={appId} quick={quick} />
        </div>
      </div>
    </div>
  );
}

function titleFor(appId: HomeAppId): string {
  if (appId === "messages") return "Répondre";
  if (appId === "guests") return "Ajouter un invité";
  if (appId === "seating") return "Placer un invité";
  if (appId === "shots") return "Cocher une prise";
  if (appId === "documents") return "Ouvrir un document";
  if (appId === "day") return "Prochain moment";
  return "Action rapide";
}

function QuickBody({ weddingId, appId, quick }: { weddingId: string; appId: HomeAppId; quick: HomeQuick }) {
  if (appId === "day") {
    return quick.nextMoment ? (
      <p className="text-2xl font-semibold">
        {quick.nextMoment.time} {quick.nextMoment.title}
      </p>
    ) : (
      <p className="text-base">Aucun moment pour l&apos;instant.</p>
    );
  }
  if (appId === "messages") return <ReplyForm weddingId={weddingId} reply={quick.reply} />;
  if (appId === "guests") return quick.canAddGuest ? <GuestForm weddingId={weddingId} /> : <p>Réservé aux mariés et à la salle.</p>;
  if (appId === "seating") return <SeatForm weddingId={weddingId} quick={quick} />;
  if (appId === "shots") return <ShotForm weddingId={weddingId} quick={quick} />;
  if (appId === "documents") {
    return quick.document ? (
      <a
        href={`/api/documents/${quick.document.id}`}
        className="inline-flex min-h-11 items-center text-base font-medium underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      >
        Ouvrir {quick.document.name}
      </a>
    ) : (
      <p>Aucun document pour l&apos;instant.</p>
    );
  }
  return <p className="text-base text-muted">Ouvrez l&apos;app d&apos;un toucher.</p>;
}

function ReplyForm({ weddingId, reply }: { weddingId: string; reply: HomeQuick["reply"] }) {
  const [body, setBody] = useState("");
  const [note, setNote] = useState("");
  if (!reply) return <p>Invitez d&apos;abord un prestataire.</p>;
  return (
    <form
      className="grid gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        const text = body.trim();
        if (!text) return;
        setNote("Envoyé.");
        setBody("");
        const form = new FormData();
        form.set("body", text);
        void sendMessage(weddingId, reply.vendorUserId, {}, form).then((result) => {
          if (result.error) setNote(result.error);
        });
      }}
    >
      <label className="grid gap-2 text-sm" htmlFor="quick-reply">
        Message à {reply.name}
        <textarea
          id="quick-reply"
          value={body}
          onChange={(event) => setBody(event.target.value)}
          rows={3}
          className="min-h-11 rounded-2xl border border-line bg-ivory px-3 py-2 text-base text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        />
      </label>
      <button type="submit" className="inline-flex min-h-11 items-center justify-center rounded-full bg-ink px-4 text-base font-medium text-ivory focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
        Envoyer
      </button>
      <p aria-live="polite" className="text-sm">{note}</p>
    </form>
  );
}

function GuestForm({ weddingId }: { weddingId: string }) {
  const [name, setName] = useState("");
  const [note, setNote] = useState("Le nom s'enregistre tout seul.");
  const saved = useRef("");
  useEffect(() => {
    const trimmed = name.trim();
    if (trimmed.length < 2 || trimmed === saved.current) return;
    const handle = window.setTimeout(() => {
      saved.current = trimmed;
      setNote("Enregistré");
      const form = new FormData();
      form.set("full_name", trimmed);
      void addGuest(weddingId, {}, form).then((result) => {
        if (result.error) {
          saved.current = "";
          setNote(result.error);
        } else {
          setName("");
        }
      });
    }, 700);
    return () => window.clearTimeout(handle);
  }, [name, weddingId]);
  return (
    <div className="grid gap-2">
      <label className="grid gap-2 text-sm" htmlFor="quick-guest">
        Nom de l&apos;invité
        <input
          id="quick-guest"
          value={name}
          onChange={(event) => setName(event.target.value)}
          autoComplete="name"
          className="min-h-11 rounded-2xl border border-line bg-ivory px-3 text-base text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        />
      </label>
      <p aria-live="polite" className="text-sm">{note}</p>
    </div>
  );
}

function SeatForm({ weddingId, quick }: { weddingId: string; quick: HomeQuick }) {
  const [placed, setPlaced] = useState("");
  if (!quick.canSeat) return <p>Le plan de table est tenu par les mariés.</p>;
  if (!quick.guest) return <p>Tous les invités sont placés.</p>;
  if (quick.tables.length === 0) return <p>Ajoutez une table dans l&apos;app Tables.</p>;
  return (
    <div>
      <p className="text-base">{quick.guest.name}</p>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label={`Placer ${quick.guest.name}`}>
        {quick.tables.map((table) => (
          <button
            key={table.id}
            type="button"
            className="inline-flex min-h-11 items-center rounded-full border border-line px-4 text-base focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            onClick={() => {
              const guest = quick.guest;
              if (!guest) return;
              setPlaced(`${guest.name} est à ${table.name}.`);
              const form = new FormData();
              form.set("wedding_id", weddingId);
              form.set("guest_id", guest.id);
              form.set("table_id", table.id);
              void assignSeat(form).then((result) => {
                if (result.error) setPlaced(result.error);
              });
            }}
          >
            {table.name}
          </button>
        ))}
      </div>
      <p aria-live="polite" className="mt-3 text-sm">{placed}</p>
    </div>
  );
}

function ShotForm({ weddingId, quick }: { weddingId: string; quick: HomeQuick }) {
  const [done, setDone] = useState(false);
  const [note, setNote] = useState("");
  if (!quick.canToggleShot || !quick.shot) return <p>Aucune prise à cocher.</p>;
  return (
    <button
      type="button"
      aria-pressed={done}
      className="inline-flex min-h-11 items-center gap-3 text-left text-base focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      onClick={() => {
        const shot = quick.shot;
        if (!shot || done) return;
        setDone(true);
        setNote(`${shot.title} est cochée.`);
        void toggleShot(weddingId, shot.id, true).then((result) => {
          if (result.error) {
            setDone(false);
            setNote(result.error);
          }
        });
      }}
    >
      <span className={`flex h-11 w-11 items-center justify-center rounded-full border border-ink ${done ? "bg-ink text-ivory" : ""}`} aria-hidden>
        {done ? "✓" : ""}
      </span>
      {quick.shot.title}
      <span className="sr-only" aria-live="polite">{note}</span>
    </button>
  );
}
