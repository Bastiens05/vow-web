/** Objectif d'abonnés payants suivi dans l'administration. */
export const PAYING_SUBSCRIBER_GOAL = 300;

export type SubscriberKpiBucket = "paying" | "offered" | "tester" | "excluded";

export type SubscriberKpiInput = {
  status?: string | null;
  comped?: boolean | null;
  betaTester?: boolean | null;
  testerUntil?: string | null;
  isAdmin?: boolean | null;
  email?: string | null;
  adminEmails?: readonly string[] | null;
  now?: Date;
};

function normalizedEmail(email: string | null | undefined): string {
  return (email ?? "").trim().toLowerCase();
}

export function isAdminAccount(input: Pick<SubscriberKpiInput, "isAdmin" | "email" | "adminEmails">): boolean {
  if (input.isAdmin) return true;
  const email = normalizedEmail(input.email);
  if (!email) return false;
  return (input.adminEmails ?? []).some((item) => normalizedEmail(item) === email);
}

/** Accès Studio 90 jours encore en cours, sans paiement. */
export function isFreeTesterAccess(input: SubscriberKpiInput): boolean {
  if (input.comped) return false;
  if (input.status === "tester") return true;
  if (!input.betaTester) return false;
  if (input.status === "active") return false;
  if (!input.testerUntil) return Boolean(input.betaTester);
  const now = (input.now ?? new Date()).getTime();
  return new Date(input.testerUntil).getTime() > now;
}

/**
 * Un abonné réel a un abonnement payant actif.
 * Les accès offerts, essais, testeurs 90 jours et comptes admin sont exclus.
 */
export function isPayingSubscriber(input: SubscriberKpiInput): boolean {
  if (input.status !== "active") return false;
  if (input.comped) return false;
  if (isAdminAccount(input)) return false;
  if (isFreeTesterAccess(input)) return false;
  return true;
}

export function subscriberKpiBucket(input: SubscriberKpiInput): SubscriberKpiBucket {
  if (input.comped) return "offered";
  if (isFreeTesterAccess(input) && !isAdminAccount(input)) return "tester";
  if (isPayingSubscriber(input)) return "paying";
  return "excluded";
}

export type SubscriberKpiCounts = {
  paying: number;
  offered: number;
  testers: number;
  goal: number;
};

export function countSubscriberKpis(rows: SubscriberKpiInput[], goal = PAYING_SUBSCRIBER_GOAL): SubscriberKpiCounts {
  const counts: SubscriberKpiCounts = { paying: 0, offered: 0, testers: 0, goal };
  for (const row of rows) {
    const bucket = subscriberKpiBucket(row);
    if (bucket === "paying") counts.paying += 1;
    if (bucket === "offered") counts.offered += 1;
    if (bucket === "tester") counts.testers += 1;
  }
  return counts;
}

export function payingGoalLabel(paying: number, goal = PAYING_SUBSCRIBER_GOAL): string {
  const safePaying = Number.isFinite(paying) ? Math.max(0, Math.floor(paying)) : 0;
  return `${safePaying} / ${goal}`;
}
