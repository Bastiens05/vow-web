"use client";

import Link from "next/link";
import { useEffect, useRef, type ReactNode } from "react";
import "./rising-menu.css";

export type RisingAction = {
  key: string;
  title: string;
  detail: string;
  icon: ReactNode;
  href?: string;
  submit?: () => void | Promise<void>;
};

export function RisingMenu({
  id,
  open,
  label,
  actions,
  placement = "float",
  onClose,
}: {
  id: string;
  open: boolean;
  label: string;
  actions: RisingAction[];
  placement?: "float" | "tab";
  onClose: () => void;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const frame = window.requestAnimationFrame(() => {
      panel.current?.querySelector<HTMLElement>("a, button")?.focus();
    });
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        closeRef.current();
        return;
      }
      if (event.key !== "Tab" || !panel.current) return;
      const items = [...panel.current.querySelectorAll<HTMLElement>("a, button")].filter((node) => !node.hasAttribute("disabled"));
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
      window.cancelAnimationFrame(frame);
      document.removeEventListener("keydown", onKey);
      opener.current?.focus();
    };
  }, [open]);

  if (!open) return null;
  return (
    <>
      <button type="button" className={`rising-menu-scrim${placement === "tab" ? " is-tab" : ""}`} aria-label="Fermer" onClick={onClose} />
      <div
        ref={panel}
        id={id}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className={`rising-menu${placement === "tab" ? " is-tab" : ""}`}
      >
        <ul>
          {actions.map((action) => (
            <li key={action.key}>
              {action.submit ? (
                <form action={action.submit}>
                  <button type="submit">
                    <ActionBody action={action} />
                  </button>
                </form>
              ) : (
                <Link href={action.href ?? "/espace"}>
                  <ActionBody action={action} />
                </Link>
              )}
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}

function ActionBody({ action }: { action: RisingAction }) {
  return (
    <>
      <span className="rising-menu-icon" aria-hidden="true">{action.icon}</span>
      <span>
        <strong>{action.title}</strong>
        <small>{action.detail}</small>
      </span>
    </>
  );
}

export function couplePlusActions(weddingId: string): RisingAction[] {
  return [
    {
      key: "invite",
      href: `/mariage/${weddingId}/equipe`,
      title: "Inviter un prestataire",
      detail: "Envoyer une invitation par e-mail",
      icon: <PlusGlyph kind="invite" />,
    },
    {
      key: "file",
      href: `/mariage/${weddingId}/documents`,
      title: "Déposer un document",
      detail: "Contrat, devis, planning…",
      icon: <PlusGlyph kind="file" />,
    },
    {
      key: "message",
      href: `/mariage/${weddingId}/messages`,
      title: "Écrire un message",
      detail: "À l'un de vos prestataires",
      icon: <PlusGlyph kind="message" />,
    },
  ];
}

export function PlusGlyph({ kind }: { kind: "invite" | "file" | "message" }) {
  const path = kind === "invite"
    ? "M8.2 10.2a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2zM4.8 17.2v-.8A3.2 3.2 0 0 1 8 13.2h.5M16.2 8.2h4M18.2 6.2v4"
    : kind === "file"
      ? "M8 4.8h5.2L18 9.6v9.6H8zM13.2 4.8V9.6H18"
      : "M5.2 6.6h13.6v8.2H10.2L6.4 18z";
  return (
    <svg viewBox="0 0 24 24">
      <path d={path} />
    </svg>
  );
}
