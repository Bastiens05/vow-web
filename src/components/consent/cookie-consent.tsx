"use client";

import { useEffect, useState } from "react";
import {
  analyticsCookieDomains,
  analyticsCookieExpiry,
  analyticsCookieNames,
  analyticsCookiePaths,
} from "@/lib/analytics-cookies";

const KEY = "ringlink-cookie-consent";
const SIX_MONTHS = 1000 * 60 * 60 * 24 * 182;

type Choice = "accepted" | "refused";

function readChoice(): Choice | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { choice?: Choice; at?: number };
    if (!parsed.at || Date.now() - parsed.at > SIX_MONTHS) return null;
    return parsed.choice === "accepted" || parsed.choice === "refused" ? parsed.choice : null;
  } catch {
    return null;
  }
}

function writeChoice(choice: Choice) {
  window.localStorage.setItem(KEY, JSON.stringify({ choice, at: Date.now() }));
}

function updateConsent(choice: Choice) {
  const granted = choice === "accepted" ? "granted" : "denied";
  const gtag = (window as Window & { gtag?: (...args: unknown[]) => void }).gtag;
  gtag?.("consent", "update", {
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    analytics_storage: granted,
  });
}

function loadAnalytics(measurementId: string) {
  if (document.getElementById("ringlink-ga")) return;
  const script = document.createElement("script");
  script.id = "ringlink-ga";
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
  document.head.appendChild(script);
  const inline = document.createElement("script");
  inline.id = "ringlink-ga-config";
  inline.text = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${measurementId}',{anonymize_ip:true});`;
  document.head.appendChild(inline);
}

function deleteAnalyticsCookies(measurementId: string) {
  const names = analyticsCookieNames(document.cookie, measurementId);
  const domains = analyticsCookieDomains(window.location.hostname);
  const paths = analyticsCookiePaths(window.location.pathname);
  for (const name of names) {
    for (const path of paths) {
      for (const domain of domains) {
        document.cookie = analyticsCookieExpiry(name, path, domain);
      }
    }
  }
}

function unloadAnalytics(measurementId: string) {
  updateConsent("refused");
  document.getElementById("ringlink-ga")?.remove();
  document.getElementById("ringlink-ga-config")?.remove();
  document.querySelectorAll('script[src*="googletagmanager.com"], script[src*="google-analytics.com"]').forEach((node) => {
    node.remove();
  });
  deleteAnalyticsCookies(measurementId);
  window.setTimeout(() => deleteAnalyticsCookies(measurementId), 400);
  updateConsent("refused");
}

export function CookieConsent({ measurementId }: { measurementId: string }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const choice = readChoice();
    if (!choice) {
      if (!measurementId) return;
      const timer = window.setTimeout(() => setOpen(true), 0);
      return () => window.clearTimeout(timer);
    }
    updateConsent(choice);
    if (choice === "accepted") loadAnalytics(measurementId);
    else unloadAnalytics(measurementId);
  }, [measurementId]);

  useEffect(() => {
    function reopen() {
      setOpen(true);
    }
    window.addEventListener("ringlink-cookies", reopen);
    return () => window.removeEventListener("ringlink-cookies", reopen);
  }, []);

  if (!open) return null;

  function choose(choice: Choice) {
    writeChoice(choice);
    updateConsent(choice);
    if (choice === "accepted") loadAnalytics(measurementId);
    else unloadAnalytics(measurementId);
    setOpen(false);
  }

  return (
    <div className="cookie-banner" role="dialog" aria-labelledby="cookie-title" aria-modal="false">
      <p id="cookie-title">Mesure d’audience</p>
      <p>
        {measurementId
          ? "Ringlink utilise Google Analytics uniquement si vous l’acceptez. Aucun cookie publicitaire."
          : "Aucun cookie de mesure n’est actif pour le moment. Vous pouvez tout de même enregistrer votre choix."}
      </p>
      <div className="cookie-actions">
        <button type="button" onClick={() => choose("refused")}>
          Tout refuser
        </button>
        <button type="button" onClick={() => choose("accepted")}>
          Tout accepter
        </button>
      </div>
    </div>
  );
}

export function CookieManageButton({ className }: { className?: string }) {
  return (
    <button
      type="button"
      className={className ? `cookie-manage ${className}` : "cookie-manage"}
      onClick={() => window.dispatchEvent(new Event("ringlink-cookies"))}
    >
      Gérer les cookies
    </button>
  );
}
