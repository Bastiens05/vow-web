"use client";

import { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname, useRouter } from "next/navigation";
import type { VendorCategory } from "@/lib/domain/categories";
import { LineIcon } from "@/components/ui/line-icon";
import { NavLink } from "@/components/ui/nav-link";
import { navigationItems, type NavItem } from "@/components/layout/navigation-items";
import { messagesListHref, messagesTabShouldReplace } from "@/lib/domain/messages-nav";
import { RisingMenu, type RisingAction } from "@/components/wedding/rising-menu";
import { signOut } from "@/server/actions/auth";

type Item = NavItem;

export function NavMenu({
  role,
  category,
  signedIn,
  variant,
  primaryWeddingId,
  actingAsCouple,
  isAdmin = false,
  messageUnread = false,
  quickReplies = [],
}: {
  role: "vendor" | "couple" | null;
  category: VendorCategory | null;
  signedIn: boolean;
  variant: "side" | "tab";
  primaryWeddingId: string | null;
  actingAsCouple: boolean;
  isAdmin?: boolean;
  messageUnread?: boolean;
  quickReplies?: string[];
}) {
  const path = usePathname() ?? "";
  const router = useRouter();
  const [repliesOpen, setRepliesOpen] = useState(false);
  const items = navigationItems(path, role, category, signedIn, primaryWeddingId, actingAsCouple, isAdmin);
  const inWedding = /^\/mariage\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(?:\/|$)/i.test(path);
  const couple = role === "couple" || actingAsCouple;
  const dock = signedIn && variant === "tab";
  const mobileCouple = couple && variant === "tab";
  const mobileVendor = role === "vendor" && !actingAsCouple && variant === "tab";
  const tabOrder = dock
    ? []
    : mobileVendor
    ? inWedding
      ? ["Messages", "Jour J", "Documents"]
      : ["Accueil", "Mariages", "Messages"]
    : ["Accueil", "Jour J", "Messages", "Documents"];
  const usePlus = mobileCouple || mobileVendor;
  const admin = items.find((item) => item.label === "Admin");
  const weddingExtras = items.filter((item) => !tabOrder.includes(item.label) && item.label !== "Réglages" && item.label !== "Admin");
  const moreTabs = usePlus
    ? mobileVendor
      ? [
          ...weddingExtras,
          { href: "/reglages", label: "Réglages", icon: "gear" as const },
          ...(admin ? [admin] : []),
        ]
      : items.filter((item) => !tabOrder.includes(item.label))
    : [];
  const openedWedding = path.match(/^\/mariage\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i)?.[1] ?? null;
  const homeHref = couple && primaryWeddingId ? `/mariage/${primaryWeddingId}` : "/espace";
  const messageHref = messagesListHref({
    role,
    actingAsCouple,
    primaryWeddingId,
    openedWeddingId: openedWedding,
  });
  const shown = dock
    ? [
        { href: homeHref, label: "Accueil", icon: "home" as const },
        { href: messageHref, label: "Messages", icon: "message" as const },
        { href: "/reglages", label: "Profil", icon: "user" as const },
      ]
    : variant !== "tab"
      ? items
      : inWedding
        ? items.slice(0, 5)
        : items.filter((item) => item.label !== "Messages" && item.label !== "Abonnement" && item.label !== "Admin").slice(0, 5);
  const label = inWedding
    ? actingAsCouple || role === "couple"
      ? "Espace mariés"
      : "Espace prestataire"
    : role === "vendor"
      ? "Navigation générale"
      : role === "couple"
        ? "Espace mariés"
        : "Navigation";
  return (
    <nav
      aria-label={label}
      data-vow-tabbar={variant === "tab" ? "" : undefined}
      className={
        variant === "tab"
          ? "fixed inset-x-0 bottom-0 z-[70] flex overflow-x-auto border-t border-line bg-ivory px-1 pt-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] text-muted md:hidden"
          : "mt-8 flex flex-1 flex-col gap-1"
      }
    >
      {shown.map((item) => (
        <NavLink
          key={item.href + item.label}
          {...item}
          active={isActive(path, item.href)}
          variant={variant}
          unread={messageUnread && item.label === "Messages"}
          onQuick={
            item.label === "Messages" && openedWedding && role === "vendor" && !actingAsCouple && quickReplies.length > 0
              ? () => setRepliesOpen(true)
              : undefined
          }
          onActivate={
            item.label === "Messages"
              ? (event) => {
                  if (messagesTabShouldReplace(path, window.location.search, item.href)) {
                    event.preventDefault();
                    router.push(item.href);
                  }
                }
              : undefined
          }
        />
      ))}
      {usePlus && !dock ? <MoreTab items={moreTabs} path={path} showSignOut={mobileVendor} messageUnread={messageUnread} /> : null}
      {repliesOpen && openedWedding && typeof document !== "undefined"
        ? createPortal(
            <QuickReplySheet
              replies={quickReplies}
              onClose={() => setRepliesOpen(false)}
              onSend={(body) => {
                setRepliesOpen(false);
                const weddingId = openedWedding;
                if (path.startsWith(`/mariage/${weddingId}/messages`)) {
                  window.dispatchEvent(new CustomEvent("vow-quick-reply", { detail: { weddingId, body } }));
                  return;
                }
                sessionStorage.setItem(`vow-quick-send:${weddingId}`, body);
                router.push(`/mariage/${weddingId}/messages`);
              }}
            />,
            document.body,
          )
        : null}
    </nav>
  );
}

function QuickReplySheet({
  replies,
  onClose,
  onSend,
}: {
  replies: string[];
  onClose: () => void;
  onSend: (body: string) => void;
}) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setReady(true), 500);
    return () => window.clearTimeout(timer);
  }, []);
  return (
    <div className="fixed inset-0 z-[80]">
      <button
        type="button"
        className="absolute inset-0 bg-black/40"
        aria-label="Fermer"
        onPointerUp={(event) => event.preventDefault()}
        onClick={() => {
          if (ready) onClose();
        }}
      />
      <div
        role="dialog"
        aria-label="Réponses rapides"
        className="absolute inset-x-0 bottom-[var(--vow-tab-height,4.25rem)] max-h-[70dvh] overflow-y-auto rounded-t-3xl border border-line bg-ivory p-4"
      >
        <h2 className="text-lg font-semibold text-ink">Réponses rapides</h2>
        <ul className="mt-3 grid gap-2">
          {replies.map((reply) => (
            <li key={reply}>
              <button
                type="button"
                className="min-h-11 w-full rounded-2xl border border-line bg-paper px-4 py-3 text-left text-base text-ink"
                onClick={() => onSend(reply)}
              >
                {reply}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function MoreTab({
  items,
  path,
  showSignOut = false,
}: {
  items: Item[];
  path: string;
  showSignOut?: boolean;
  messageUnread?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const active = items.some((item) => isActive(path, item.href));
  const actions: RisingAction[] = [
    ...items.map((item) => ({
      key: item.href + item.label,
      href: item.href,
      title: item.label,
      detail: menuDetail(item.label),
      icon: <LineIcon name={item.icon} />,
    })),
    ...(showSignOut
      ? [{
          key: "out",
          title: "Déconnexion",
          detail: "Quitter la session",
          icon: <LineIcon name="logout" />,
          submit: signOut,
        }]
      : []),
  ];
  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        aria-haspopup="dialog"
        className={`flex min-h-[3.25rem] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl px-1 text-xs font-medium transition active:scale-95 ${active || open ? "text-ink" : "text-muted"}`}
        onClick={() => setOpen((value) => !value)}
      >
        <LineIcon name="more" />
        <span className="text-xs leading-none">Plus</span>
      </button>
      <RisingMenu id={menuId} open={open} label="Plus" placement="tab" actions={actions} onClose={() => setOpen(false)} />
    </>
  );
}

function menuDetail(label: string) {
  const known: Record<string, string> = {
    Brief: "Le résumé de ce mariage",
    Documents: "Contrat, devis, planning…",
    Invitations: "Envoyer une invitation",
    "Mon dossier": "Votre suivi avec le couple",
    Questions: "Le questionnaire du couple",
    Réglages: "Compte et préférences",
    Paiements: "Factures et encaissements",
    Messages: "Écrire au couple",
    "Jour J": "Le déroulé du jour",
    Planning: "Les tâches à venir",
    Prestataires: "L'équipe du mariage",
    Tables: "Le plan de table",
    Régimes: "Allergies et menus",
    Prises: "La liste des photos",
    Beauté: "Le planning beauté",
    Admin: "Outils d'administration",
  };
  return known[label] ?? "Ouvrir";
}

function isActive(path: string, href: string) {
  if (href === "/espace" || href === "/" || href === "/mariages" || href === "/messages" || href === "/nouveautes" || href === "/alertes" || href === "/reglages" || href === "/demandes") {
    return path === href;
  }
  if (/^\/mariage\/[^/]+$/.test(href)) return path === href;
  return path === href || path.startsWith(`${href}/`);
}
