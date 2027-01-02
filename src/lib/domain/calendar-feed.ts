export function calendarFeedPath(token: string): string {
  return `/api/calendar/${token}`;
}

export function calendarFeedUrl(origin: string, token: string): string {
  return `${origin.replace(/\/$/, "")}${calendarFeedPath(token)}`;
}

export function calendarFeedLooksPrivate(url: string): boolean {
  return /\/api\/calendar\/[a-f0-9]{16,}$/i.test(url);
}

export function isLocalOrigin(origin: string): boolean {
  try {
    const host = new URL(origin).hostname.toLowerCase();
    return host === "localhost" || host === "127.0.0.1" || host === "::1" || host.endsWith(".localhost");
  } catch {
    return /localhost|127\.0\.0\.1/i.test(origin);
  }
}

/** Origine publique du flux : hôte de la requête, sinon preview Vercel, sinon le site. Jamais localhost. */
export function publicCalendarOrigin(input: {
  requestOrigin?: string | null;
  vercelEnv?: string | null;
  vercelUrl?: string | null;
  siteUrl?: string | null;
}): string {
  const preview =
    input.vercelEnv === "preview" && input.vercelUrl
      ? `https://${input.vercelUrl.replace(/^https?:\/\//, "").replace(/\/$/, "")}`
      : null;
  for (const candidate of [input.requestOrigin, preview, input.siteUrl, "https://ringlink.fr"]) {
    if (candidate && !isLocalOrigin(candidate)) return candidate.replace(/\/$/, "");
  }
  return "https://ringlink.fr";
}

export function calendarWebcalUrl(httpsUrl: string): string {
  return httpsUrl.replace(/^https:/i, "webcal:").replace(/^http:/i, "webcal:");
}

export function googleCalendarSubscribeUrl(httpsUrl: string): string {
  return `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(calendarWebcalUrl(httpsUrl))}`;
}

export function outlookCalendarSubscribeUrl(httpsUrl: string): string {
  return `https://outlook.live.com/calendar/0/addfromweb?url=${encodeURIComponent(httpsUrl)}&name=${encodeURIComponent("Ringlink")}`;
}
