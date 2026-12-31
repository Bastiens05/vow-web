"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";

type UnsavedChangesValue = {
  dirty: boolean;
  confirmLeave: (href: string) => boolean;
};

const UnsavedChangesContext = createContext<UnsavedChangesValue>({
  dirty: false,
  confirmLeave: () => true,
});

export function useUnsavedChanges() {
  return useContext(UnsavedChangesContext);
}

function isTrackableField(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.closest("[data-unsaved-ignore]")) return false;
  const field = target.closest("input, textarea, select");
  if (!(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement || field instanceof HTMLSelectElement)) {
    return false;
  }
  if (field instanceof HTMLInputElement) {
    const type = field.type;
    if (type === "hidden" || type === "submit" || type === "button" || type === "reset" || type === "file") return false;
  }
  return Boolean(field.closest("form"));
}

function currentHref() {
  return `${window.location.pathname}${window.location.search}${window.location.hash}`;
}

export function UnsavedChangesProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "";
  const router = useRouter();
  const [dirty, setDirty] = useState(false);
  const [pendingHref, setPendingHref] = useState<string | null>(null);
  const [seenPath, setSeenPath] = useState(pathname);
  const dirtyRef = useRef(false);
  const stayHrefRef = useRef("");

  if (pathname !== seenPath) {
    setSeenPath(pathname);
    setDirty(false);
    setPendingHref(null);
  }

  useEffect(() => {
    dirtyRef.current = dirty;
    stayHrefRef.current = currentHref();
  }, [pathname, dirty]);

  useEffect(() => {
    const markDirty = (event: Event) => {
      if (isTrackableField(event.target)) setDirty(true);
    };
    const markClean = (event: Event) => {
      if (event.target instanceof HTMLFormElement && !event.target.closest("[data-unsaved-ignore]")) {
        setDirty(false);
      }
    };
    const warn = (event: BeforeUnloadEvent) => {
      if (!dirtyRef.current) return;
      event.preventDefault();
      event.returnValue = "";
    };
    const guardLink = (event: MouseEvent) => {
      if (!dirtyRef.current || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }
      const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!(link instanceof HTMLAnchorElement) || link.target === "_blank" || link.hasAttribute("download")) return;
      const url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;
      event.preventDefault();
      setPendingHref(`${url.pathname}${url.search}${url.hash}`);
    };
    const guardHistory = () => {
      if (!dirtyRef.current) return;
      const destination = currentHref();
      const stay = stayHrefRef.current || destination;
      if (destination === stay) return;
      window.history.pushState(window.history.state, "", stay);
      setPendingHref(destination);
    };
    document.addEventListener("input", markDirty, true);
    document.addEventListener("change", markDirty, true);
    document.addEventListener("submit", markClean, true);
    document.addEventListener("click", guardLink, true);
    window.addEventListener("beforeunload", warn);
    window.addEventListener("popstate", guardHistory);
    return () => {
      document.removeEventListener("input", markDirty, true);
      document.removeEventListener("change", markDirty, true);
      document.removeEventListener("submit", markClean, true);
      document.removeEventListener("click", guardLink, true);
      window.removeEventListener("beforeunload", warn);
      window.removeEventListener("popstate", guardHistory);
    };
  }, []);

  const confirmLeave = useCallback((href: string) => {
    if (!dirtyRef.current) return true;
    setPendingHref(href);
    return false;
  }, []);

  const value = useMemo(() => ({ dirty, confirmLeave }), [dirty, confirmLeave]);

  return (
    <UnsavedChangesContext.Provider value={value}>
      {children}
      {pendingHref ? (
        <div className="rl-leave-dialog" role="presentation">
          <div className="rl-leave-dialog-card" role="dialog" aria-modal="true" aria-labelledby="rl-leave-title">
            <p id="rl-leave-title">Quitter sans enregistrer ?</p>
            <div className="rl-leave-dialog-actions">
              <button type="button" className="rl-leave-stay" onClick={() => setPendingHref(null)}>
                Rester
              </button>
              <button
                type="button"
                className="rl-leave-quit"
                onClick={() => {
                  const href = pendingHref;
                  dirtyRef.current = false;
                  setDirty(false);
                  setPendingHref(null);
                  router.push(href);
                }}
              >
                Quitter
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </UnsavedChangesContext.Provider>
  );
}
