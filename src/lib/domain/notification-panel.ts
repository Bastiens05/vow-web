export type NotificationPanelItem = {
  id: string;
  body: string;
  href: string;
  createdAt: string;
  unread: boolean;
  kind: "note" | "invite" | "offer" | "admin";
};

export function notificationTarget(kind: string, weddingId: string | null, authorId: string | null): string {
  if (kind === "message" && weddingId && authorId) return `/mariage/${weddingId}/messages?avec=${authorId}`;
  if (kind === "message" && weddingId) return `/mariage/${weddingId}/messages`;
  if (kind === "reminder" && weddingId) return `/mariage/${weddingId}`;
  if (weddingId) return `/mariage/${weddingId}/jour`;
  return "/nouveautes";
}

export function notificationForUser(
  note: { recipient_user_id: string | null; author_id: string | null; kind: string },
  userId: string,
): boolean {
  return (
    note.recipient_user_id === userId ||
    (note.recipient_user_id == null && note.author_id !== userId && note.kind !== "message")
  );
}

export function vendorHidesFloatingChrome(pathname: string): boolean {
  return pathname === "/espace" || pathname.startsWith("/espace/rendez-vous") || pathname.startsWith("/mariage/");
}

export function coupleHomePath(pathname: string): boolean {
  return pathname === "/espace" || /^\/mariage\/[^/]+$/.test(pathname);
}
