"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  Camera,
  CircleHelp,
  Clock,
  ChevronRight,
  FileText,
  Folder,
  LayoutGrid,
  ListChecks,
  MapPin,
  MessageCircle,
  Music,
  Sparkles,
  Handshake,
  Users,
  UtensilsCrossed,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { couplePrimaryEntries, type HomeApp, type HomeAppId } from "@/lib/domain/home-apps";
import { countdownLabel } from "@/lib/domain/next-actions";
import type { HomeQuick } from "@/server/home-quick";
import { applyQuestionTemplate } from "@/server/actions/daypack";
import { addWeddingSong, moveWeddingSong, searchItunes } from "@/server/actions/music";
import { saveWeddingPlace } from "@/server/actions/places";
import { saveGuestFamily } from "@/server/actions/shots";
import { addGuest } from "@/server/actions/sheets";
import { createInvitation } from "@/server/actions/weddings";
import { OFFERED_CATEGORIES, categoryLabel } from "@/lib/domain/categories";
import { MUSIC_MOMENTS, musicMomentLabel } from "@/lib/domain/music";
import { PLACE_KINDS, placeKindLabel } from "@/lib/domain/places";
import { messageFromError } from "@/lib/errors";
import { safeFileName, validateUpload } from "@/lib/domain/uploads";
import { removeOwnedFile, uploadOwnedFile } from "@/lib/upload-owned";
import { createClient } from "@/lib/supabase/client";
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
  vendors: Handshake,
};

const emptyQuick: HomeQuick = {
  nextMoment: null as { title: string; time: string; kind?: "preparation" | "day" } | null,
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
      <div className="vow-app-grid mt-10 grid grid-cols-3 gap-y-8 sm:grid-cols-4 lg:mt-16 lg:grid-cols-6">
        {Array.from({ length: 8 }, (_, index) => (
          <div key={index} className="mx-auto h-[5.5rem] w-[5.5rem] rounded-[22px] bg-ink/10 motion-safe:animate-pulse lg:h-24 lg:w-24" />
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
  couple = false,
}: {
  weddingId: string;
  days: number | null;
  next: { label: string; href: string } | null;
  weather: string | null;
  apps: HomeApp[];
  quick?: HomeQuick;
  couple?: boolean;
}) {
  const [shotDone, setShotDone] = useState(false);
  const [shotNote, setShotNote] = useState("");
  const moment = quick.nextMoment;
  return (
    <div className="w-full">
      <section aria-label="Aujourd'hui" className="vow-hero rounded-[24px] bg-ivory px-4 pb-2 pt-2 text-ink md:rounded-[28px] md:px-6 md:pb-6 md:pt-5 lg:grid lg:grid-cols-[minmax(0,1.1fr)_minmax(16rem,0.9fr)] lg:items-center lg:gap-8 lg:rounded-[32px] lg:px-8 lg:py-6">
        <div className="min-w-0">
          <p className="vow-hero-count text-4xl font-semibold tracking-tight tabular-nums lg:text-6xl">{countdownLabel(days)}</p>
          {moment ? (
            <p className="mt-1 text-base font-medium lg:text-lg">
              {moment.kind === "preparation" ? "Prochaine échéance" : "Prochain moment"} · {moment.time} {moment.title}
            </p>
          ) : (
            <p className="mt-1 text-base text-muted">Le déroulé n&apos;a pas encore de moment.</p>
          )}
        </div>
        <div className="mt-1 min-w-0 lg:mt-0">
        {next ? (
          <Link
            href={next.href}
            className="mt-2 inline-flex min-h-11 items-center rounded-[12px] bg-ink px-4 text-base font-medium text-ivory no-underline"
          >
            {next.label}
          </Link>
        ) : null}
        <div className="mt-1 flex flex-col gap-1 md:mt-4 md:gap-2">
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
              className="inline-flex min-h-11 items-center gap-2 rounded-2xl bg-white/10 px-3 text-base no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f7f3ec]"
            >
              <FileText className="h-5 w-5 shrink-0" aria-hidden />
              <span className="min-w-0 flex-1 truncate">{quick.document.name}</span>
              <ChevronRight className="h-4 w-4 shrink-0" aria-hidden />
            </a>
          ) : null}
        </div>
        <p className="sr-only" aria-live="polite">
          {shotNote}
        </p>
        {weather ? <p className="mt-2 text-sm text-muted md:mt-4 md:text-base">{weather}</p> : null}
        </div>
      </section>
      {couple ? <CoupleFocus weddingId={weddingId} apps={apps} /> : null}
      {couple ? (
        <details className="mt-8">
          <summary className="min-h-11 cursor-pointer text-sm font-medium">Plus</summary>
          <AppGrid weddingId={weddingId} apps={apps} quick={quick} />
        </details>
      ) : (
        <AppGrid weddingId={weddingId} apps={apps} quick={quick} />
      )}
    </div>
  );
}

const GROUPS: { title: string; ids: HomeAppId[] }[] = [
  { title: "Sur place", ids: ["day", "places", "shots", "beauty"] },
  { title: "Préparer", ids: ["guests", "seating", "diets", "budget", "planning", "music", "documents", "messages", "questions", "vendors"] },
];

function actionLabel(id: HomeAppId, quick: HomeQuick): string | null {
  if (id === "day" && quick.nextMoment) return "Moment";
  if (id === "day" && quick.reply && !quick.canInvite) return "Répondre";
  if (id === "guests" && quick.canAddGuest && (quick.familyGuests?.length ?? 0) > 0) return "Famille";
  if (id === "vendors" && (quick.canInvite || quick.reply)) return quick.canInvite ? "Inviter" : "Répondre";
  if (id === "documents") return "Déposer";
  if (id === "questions" && quick.canAsk) return "Questionnaire";
  if (id === "places" && quick.canInvite) return "Lieu";
  if (id === "music" && quick.canInvite) return "Titre";
  return null;
}

function CoupleFocus({ weddingId, apps }: { weddingId: string; apps: HomeApp[] }) {
  const entries = couplePrimaryEntries(weddingId, apps);
  return (
    <ul className="mt-8 grid gap-3">
      {entries.map((entry) => (
        <li key={entry.href}>
          <Link href={entry.href} className="flex min-h-14 items-center justify-between rounded-2xl border border-line bg-paper px-4 text-base font-medium text-ink no-underline">
            <span>{entry.label}</span>
            {entry.badge > 0 ? <span className="text-sm text-muted">{entry.badge}</span> : null}
          </Link>
        </li>
      ))}
    </ul>
  );
}

function AppGrid({ weddingId, apps, quick }: { weddingId: string; apps: HomeApp[]; quick: HomeQuick }) {
  const [focusIndex, setFocusIndex] = useState(0);
  const [sheet, setSheet] = useState<HomeAppId | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const [columns, setColumns] = useState(3);
  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const desk = window.matchMedia("(min-width: 1440px)");
    const wide = window.matchMedia("(min-width: 1024px)");
    const mid = window.matchMedia("(min-width: 640px)");
    const apply = () => setColumns(desk.matches ? 8 : wide.matches ? 6 : mid.matches ? 4 : 3);
    apply();
    desk.addEventListener("change", apply);
    wide.addEventListener("change", apply);
    mid.addEventListener("change", apply);
    return () => {
      desk.removeEventListener("change", apply);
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
      <div
        ref={list}
        aria-label="Apps"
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
        {GROUPS.map((group) => {
          const items = group.ids.flatMap((id) => {
            const app = apps.find((item) => item.id === id);
            return app ? [app] : [];
          });
          if (items.length === 0) return null;
          return (
            <section key={group.title} className="mt-6 w-full">
              <h2 className="vow-group-title">{group.title}</h2>
              <ul aria-label={group.title} className="vow-app-grid mt-3 grid w-full grid-cols-3 gap-x-3 gap-y-4 sm:grid-cols-4 lg:grid-cols-6 min-[1440px]:grid-cols-8!">
                {items.map((app) => {
                  const index = apps.findIndex((item) => item.id === app.id);
                  const action = actionLabel(app.id, quick);
                  return (
                    <li key={app.id}>
                      <AppTile
                        app={app}
                        action={action}
                        focused={index === focusIndex}
                        onFocus={() => setFocusIndex(index)}
                        onQuick={() => {
                          if (action) setSheet(app.id);
                        }}
                      />
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
      {sheet && actionLabel(sheet, quick) ? (
        <QuickSheet weddingId={weddingId} appId={sheet} quick={quick} onClose={() => setSheet(null)} />
      ) : null}
    </>
  );
}

function AppTile({
  app,
  action,
  focused,
  onFocus,
  onQuick,
}: {
  app: HomeApp;
  action: string | null;
  focused: boolean;
  onFocus: () => void;
  onQuick: () => void;
}) {
  const Icon = ICONS[app.id];
  const startY = useRef(0);
  const timer = useRef<number | null>(null);
  const held = useRef(false);
  const label = [app.label, app.detail, app.badge > 0 ? `${app.badge} en attente` : null].filter(Boolean).join(", ");
  function clearHold() {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = null;
  }
  return (
    <div className="flex flex-col items-center">
    <Link
      href={app.href}
      aria-label={label}
      tabIndex={focused ? 0 : -1}
      onFocus={onFocus}
      className="flex min-h-11 flex-col items-center gap-2 rounded-2xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
      onMouseDown={() => {
        held.current = false;
        clearHold();
        timer.current = window.setTimeout(() => {
          if (!action) return;
          held.current = true;
          onQuick();
        }, 450);
      }}
      onPointerDown={(event) => {
        startY.current = event.clientY;
        held.current = false;
        clearHold();
        timer.current = window.setTimeout(() => {
          if (!action) return;
          held.current = true;
          onQuick();
        }, 450);
      }}
      onPointerUp={(event) => {
        clearHold();
        if (action && startY.current - event.clientY > 28) {
          held.current = true;
          onQuick();
        }
      }}
      onPointerCancel={clearHold}
      onContextMenu={(event) => {
        if (!action) return;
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
        if (action && (event.key === "ContextMenu" || (event.key === "Enter" && event.shiftKey))) {
          event.preventDefault();
          onQuick();
        }
      }}
    >
      <span className="relative flex h-[5.5rem] w-[5.5rem] items-center justify-center rounded-[22px] border border-line bg-paper text-ink lg:h-24 lg:w-24">
        <Icon className="h-7 w-7" strokeWidth={1.5} aria-hidden />
        {app.badge > 0 ? (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1 text-[11px] font-medium text-ivory">
            {app.badge > 9 ? "9+" : app.badge}
          </span>
        ) : null}
        {app.attention ? (
          <span className="absolute -bottom-1 right-1 rounded-full bg-ink px-1.5 text-[10px] font-medium leading-4 text-ivory">
            {app.attention}
          </span>
        ) : null}
      </span>
      <span className="max-w-[6.5rem] text-center text-[15px] leading-5 text-ink">{app.label}</span>
      {app.detail ? <span className="max-w-[6.5rem] text-center text-[13px] leading-4 text-muted">{app.detail}</span> : null}
    </Link>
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
          {sheetTitle(appId, quick)}
        </h2>
        <div className="mt-4">
          <QuickBody weddingId={weddingId} appId={appId} quick={quick} />
        </div>
      </div>
    </div>
  );
}

function sheetTitle(appId: HomeAppId, quick: HomeQuick): string {
  if (appId === "day" && quick.nextMoment) return titleFor(appId);
  if (appId === "vendors" && quick.canInvite && quick.reply) return "Prestataires";
  return actionLabel(appId, quick) ?? titleFor(appId);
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
    return (
      <div className="grid gap-6">
        {quick.nextMoment ? (
          <p className="text-2xl font-semibold">
            {quick.nextMoment.time} {quick.nextMoment.title}
          </p>
        ) : null}
        {!quick.canInvite && quick.reply ? <ReplyForm weddingId={weddingId} reply={quick.reply} /> : null}
      </div>
    );
  }
  if (appId === "messages") return <ReplyForm weddingId={weddingId} reply={quick.reply} />;
  if (appId === "guests" && quick.canAddGuest && (quick.familyGuests?.length ?? 0) > 0) {
    return <FamilyForm weddingId={weddingId} guests={quick.familyGuests ?? []} />;
  }
  if (appId === "guests") return quick.canAddGuest ? <GuestForm weddingId={weddingId} /> : <p>Réservé aux mariés et à la salle.</p>;
  if (appId === "seating") return <SeatForm weddingId={weddingId} quick={quick} />;
  if (appId === "shots") return <ShotForm weddingId={weddingId} quick={quick} />;
  if (appId === "vendors" && (quick.canInvite || quick.reply)) {
    return (
      <div className="grid gap-6">
        {quick.canInvite ? <InviteForm weddingId={weddingId} /> : null}
        {quick.reply ? <ReplyForm weddingId={weddingId} reply={quick.reply} /> : null}
      </div>
    );
  }
  if (appId === "questions" && quick.canAsk) return <QuestionForm weddingId={weddingId} />;
  if (appId === "places" && quick.canInvite) return <PlaceForm weddingId={weddingId} />;
  if (appId === "music" && quick.canInvite) return <MusicForm weddingId={weddingId} songs={quick.songs ?? []} />;
  if (appId === "documents") return <UploadForm weddingId={weddingId} />;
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
        Répondre à {reply.name}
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

function InviteForm({ weddingId }: { weddingId: string }) {
  const [note, setNote] = useState("");
  return (
    <form
      className="grid gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        form.set("wedding_id", weddingId);
        form.set("role", "vendor");
        setNote("Invitation envoyée.");
        void createInvitation({}, form).then((result) => {
          if (result.error) setNote(result.error);
        });
      }}
    >
      <label className="grid gap-2 text-sm" htmlFor="invite-email">
        E-mail
        <input id="invite-email" name="email" type="email" required className="min-h-11 rounded-2xl border border-line px-3" />
      </label>
      <label className="grid gap-2 text-sm" htmlFor="invite-trade">
        Métier
        <select id="invite-trade" name="invitee_trade" required className="min-h-11 rounded-2xl border border-line bg-paper px-3">
          {OFFERED_CATEGORIES.map((category) => (
            <option key={category} value={category}>{categoryLabel(category)}</option>
          ))}
        </select>
      </label>
      <button type="submit" className="inline-flex min-h-11 items-center justify-center rounded-full bg-ink px-4 text-ivory">Inviter</button>
      <p aria-live="polite" className="text-sm">{note}</p>
    </form>
  );
}

function FamilyForm({ weddingId, guests }: { weddingId: string; guests: { id: string; name: string }[] }) {
  const [note, setNote] = useState("");
  return (
    <form
      className="grid gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        setNote("Famille enregistrée.");
        void saveGuestFamily(weddingId, {}, form).then((result) => {
          if (result.error) setNote(result.error);
        });
      }}
    >
      <label className="grid gap-2 text-sm" htmlFor="family-name">
        Nom
        <input id="family-name" name="label" required className="min-h-11 rounded-2xl border border-line px-3" />
      </label>
      <label className="grid gap-2 text-sm" htmlFor="family-side">
        Côté
        <select id="family-side" name="side" className="min-h-11 rounded-2xl border border-line bg-paper px-3">
          <option value="one">Partenaire 1</option>
          <option value="two">Partenaire 2</option>
        </select>
      </label>
      <label className="grid gap-2 text-sm" htmlFor="family-guest">
        Invité
        <select id="family-guest" name="guest_id" className="min-h-11 rounded-2xl border border-line bg-paper px-3">
          {guests.map((guest) => (
            <option key={guest.id} value={guest.id}>{guest.name}</option>
          ))}
        </select>
      </label>
      <button type="submit" className="inline-flex min-h-11 items-center justify-center rounded-full bg-ink px-4 text-ivory">Créer</button>
      <p aria-live="polite" className="text-sm">{note}</p>
    </form>
  );
}

function QuestionForm({ weddingId }: { weddingId: string }) {
  const [note, setNote] = useState("");
  return (
    <form
      action={(form) => {
        form.set("wedding_id", weddingId);
        setNote("Questionnaire créé.");
        void applyQuestionTemplate(weddingId, form).then(() => undefined);
      }}
    >
      <button type="submit" className="inline-flex min-h-11 items-center justify-center rounded-full bg-ink px-4 text-ivory">Créer le questionnaire</button>
      <p aria-live="polite" className="mt-2 text-sm">{note}</p>
    </form>
  );
}

function PlaceForm({ weddingId }: { weddingId: string }) {
  const [note, setNote] = useState("");
  return (
    <form
      className="grid gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        form.set("wedding_id", weddingId);
        setNote("Lieu enregistré.");
        void saveWeddingPlace({}, form).then((result) => {
          if (result.error) setNote(result.error);
        });
      }}
    >
      <label className="grid gap-2 text-sm" htmlFor="place-kind">
        Type, autre que la cérémonie
        <select id="place-kind" name="kind" defaultValue="reception" className="min-h-11 rounded-2xl border border-line bg-paper px-3">
          {PLACE_KINDS.filter((kind) => kind !== "ceremony").map((kind) => (
            <option key={kind} value={kind}>{placeKindLabel(kind)}</option>
          ))}
        </select>
      </label>
      <label className="grid gap-2 text-sm" htmlFor="place-label">
        Adresse
        <input id="place-label" name="label" required className="min-h-11 rounded-2xl border border-line px-3" />
      </label>
      <button type="submit" className="inline-flex min-h-11 items-center justify-center rounded-full bg-ink px-4 text-ivory">Enregistrer</button>
      <p aria-live="polite" className="text-sm">{note}</p>
    </form>
  );
}

function MusicForm({ weddingId, songs }: { weddingId: string; songs: { id: string; title: string; moment: string }[] }) {
  const [note, setNote] = useState("");
  return (
    <form
      className="grid gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const title = String(form.get("title") ?? "").trim();
        const moment = String(form.get("moment") ?? "party");
        const songId = String(form.get("song_id") ?? "");
        setNote("Enregistré.");
        if (songId) {
          void moveWeddingSong(weddingId, songId, moment).then((result) => {
            if (result.error) setNote(result.error);
          });
          return;
        }
        void searchItunes(title).then(async (found) => {
          const track = found.tracks[0];
          if (!track) {
            setNote(found.error ?? "Aucun titre trouvé.");
            return;
          }
          const result = await addWeddingSong(weddingId, moment, track);
          if (result.error) setNote(result.error);
        });
      }}
    >
      <label className="grid gap-2 text-sm" htmlFor="song-title">
        Titre
        <input id="song-title" name="title" className="min-h-11 rounded-2xl border border-line px-3" />
      </label>
      {songs.length > 0 ? (
        <label className="grid gap-2 text-sm" htmlFor="song-move">
          Déplacer
          <select id="song-move" name="song_id" className="min-h-11 rounded-2xl border border-line bg-paper px-3">
            <option value="">Nouveau titre</option>
            {songs.map((song) => (
              <option key={song.id} value={song.id}>{song.title}</option>
            ))}
          </select>
        </label>
      ) : null}
      <label className="grid gap-2 text-sm" htmlFor="song-moment">
        Moment
        <select id="song-moment" name="moment" defaultValue="party" className="min-h-11 rounded-2xl border border-line bg-paper px-3">
          {MUSIC_MOMENTS.filter((moment) => moment !== "entrance").map((moment) => (
            <option key={moment} value={moment}>{musicMomentLabel(moment)}</option>
          ))}
        </select>
      </label>
      <button type="submit" className="inline-flex min-h-11 items-center justify-center rounded-full bg-ink px-4 text-ivory">Enregistrer</button>
      <p aria-live="polite" className="text-sm">{note}</p>
    </form>
  );
}

function UploadForm({ weddingId }: { weddingId: string }) {
  const [note, setNote] = useState("");
  return (
    <form
      className="grid gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        const file = (event.currentTarget.elements.namedItem("file") as HTMLInputElement).files?.[0];
        if (!file) return;
        const check = validateUpload(file, "document");
        if (!check.ok) {
          setNote(check.error);
          return;
        }
        setNote("Dépôt en cours.");
        void (async () => {
          const supabase = createClient();
          const { data } = await supabase.auth.getUser();
          const userId = data.user?.id;
          if (!userId) {
            setNote("Connectez-vous à nouveau.");
            return;
          }
          const path = `${weddingId}/${userId}/${crypto.randomUUID()}-${safeFileName(file.name)}`;
          let alive = true;
          const stop = () => {
            alive = false;
          };
          window.addEventListener("pagehide", stop);
          const uploaded = await uploadOwnedFile("wedding-documents", path, file, () => alive);
          if (uploaded.error || !alive) {
            window.removeEventListener("pagehide", stop);
            if (uploaded.error) setNote(uploaded.error);
            else await removeOwnedFile("wedding-documents", path);
            return;
          }
          const inserted = await supabase.from("documents").insert({
            wedding_id: weddingId,
            uploaded_by: userId,
            storage_path: path,
            file_name: file.name.slice(0, 180),
            mime_type: file.type || "application/octet-stream",
            size_bytes: file.size,
          });
          window.removeEventListener("pagehide", stop);
          if (inserted.error || !alive) {
            await removeOwnedFile("wedding-documents", path);
            setNote(inserted.error ? messageFromError(inserted.error) : "Dépôt interrompu.");
            return;
          }
          setNote("Document déposé.");
        })();
      }}
    >
      <input name="file" type="file" required className="min-h-11 text-sm" />
      <button type="submit" className="inline-flex min-h-11 items-center justify-center rounded-full bg-ink px-4 text-ivory">Déposer</button>
      <p aria-live="polite" className="text-sm">{note}</p>
    </form>
  );
}
