"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { READ_ONLY_WRITE_MESSAGE, readOnlyWriteAllowed } from "@/lib/domain/read-only";

export function ReadOnlyGuard({ enabled }: { enabled: boolean }) {
  const path = usePathname() ?? "";
  const search = useSearchParams();
  const allowed = readOnlyWriteAllowed(path, search?.toString() ?? "");
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled || allowed) return;
    const root = document.body;
    root.dataset.readonly = "1";

    function disableWrites() {
      document.querySelectorAll<HTMLButtonElement | HTMLInputElement>("button[type='submit'], input[type='submit'], button.btn.primary, .btn.primary").forEach((node) => {
        if (node.closest("[data-allow-readonly]")) return;
        if (node instanceof HTMLButtonElement || node instanceof HTMLInputElement) {
          node.disabled = true;
          node.setAttribute("aria-disabled", "true");
          node.title = READ_ONLY_WRITE_MESSAGE;
        }
      });
    }

    function onSubmit(event: Event) {
      const form = event.target;
      if (!(form instanceof HTMLFormElement)) return;
      if (form.closest("[data-allow-readonly]")) return;
      const submitter = (event as SubmitEvent).submitter;
      if (submitter instanceof HTMLElement && submitter.closest("[data-allow-readonly]")) return;
      event.preventDefault();
      event.stopPropagation();
      setNote(READ_ONLY_WRITE_MESSAGE);
    }

    disableWrites();
    const observer = new MutationObserver(disableWrites);
    observer.observe(root, { childList: true, subtree: true });
    document.addEventListener("submit", onSubmit, true);
    return () => {
      delete root.dataset.readonly;
      observer.disconnect();
      document.removeEventListener("submit", onSubmit, true);
    };
  }, [allowed, enabled]);

  if (!enabled || allowed) return null;
  return (
    <div className="rl-readonly-note" role="status">
      <p>
        {note ?? READ_ONLY_WRITE_MESSAGE}{" "}
        <Link href="/abonnement">Voir l&apos;abonnement</Link>
        {" · "}
        <Link href="/api/compte/export">Exporter mes données</Link>
      </p>
    </div>
  );
}
