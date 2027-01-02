export function calendarFeedPath(token: string): string {
  return `/api/calendar/${token}`;
}

export function calendarFeedUrl(origin: string, token: string): string {
  return `${origin.replace(/\/$/, "")}${calendarFeedPath(token)}`;
}

export function calendarFeedLooksPrivate(url: string): boolean {
  return /\/api\/calendar\/[a-f0-9]{16,}$/i.test(url);
}
