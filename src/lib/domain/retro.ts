import { isVendorCategory, type VendorCategory } from "@/lib/domain/categories";

export type RetroTemplate = {
  key: string;
  title: string;
  months: number;
  days: number;
  trades?: readonly VendorCategory[];
};

/** Milestones every wedding gets, plus one line per trade that has joined. */
export const RETRO_TEMPLATES: readonly RetroTemplate[] = [
  { key: "venue", title: "Réserver le lieu", months: 12, days: 0 },
  { key: "photographer", title: "Réserver le photographe", months: 9, days: 0, trades: ["photographer"] },
  { key: "videographer", title: "Réserver le vidéaste", months: 9, days: 0, trades: ["videographer"] },
  { key: "attire", title: "Choisir les tenues", months: 8, days: 0, trades: ["attire"] },
  { key: "planner", title: "Brief avec le wedding planner", months: 10, days: 0, trades: ["planner"] },
  { key: "stationery", title: "Commander les faire-part", months: 6, days: 0, trades: ["stationery"] },
  { key: "florist", title: "Valider les fleurs", months: 3, days: 0, trades: ["florist"] },
  { key: "decor", title: "Valider la décoration", months: 3, days: 0, trades: ["decor"] },
  { key: "cake", title: "Commander la pièce montée", months: 3, days: 0, trades: ["cake"] },
  { key: "animation", title: "Réserver l'animation", months: 3, days: 0, trades: ["animation"] },
  { key: "officiant", title: "Préparer la cérémonie avec l'officiant", months: 4, days: 0, trades: ["officiant"] },
  { key: "caterer", title: "Envoyer la liste des régimes au traiteur", months: 2, days: 0, trades: ["caterer"] },
  { key: "wine", title: "Choisir les vins", months: 2, days: 0, trades: ["wine"] },
  { key: "hair", title: "Réserver le coiffeur", months: 2, days: 0, trades: ["hair"] },
  { key: "makeup", title: "Réserver le maquilleur", months: 2, days: 0, trades: ["makeup"] },
  { key: "beauty", title: "Réserver coiffure et maquillage", months: 2, days: 0, trades: ["beauty"] },
  { key: "transport", title: "Organiser les trajets", months: 2, days: 0, trades: ["transport"] },
  { key: "seating", title: "Plan de table", months: 1, days: 0 },
  { key: "dj", title: "Vérifier le déroulé avec le DJ", months: 0, days: 7, trades: ["dj"] },
];

export type RetroDraft = { key: string; title: string; dueOn: string };

export function shiftWeddingDate(iso: string, monthsBack: number, daysBack = 0): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return iso;
  let year = Number(match[1]);
  let month = Number(match[2]) - monthsBack;
  while (month <= 0) {
    month += 12;
    year -= 1;
  }
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const day = Math.min(Number(match[3]), lastDay);
  const date = new Date(Date.UTC(year, month - 1, day));
  date.setUTCDate(date.getUTCDate() - daysBack);
  return date.toISOString().slice(0, 10);
}

export function addDays(iso: string, days: number): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return iso;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function retroDrafts(weddingDate: string, trades: readonly string[]): RetroDraft[] {
  const present = new Set(trades.filter(isVendorCategory));
  return RETRO_TEMPLATES.filter((template) => !template.trades || template.trades.some((trade) => present.has(trade)))
    .map((template) => ({
      key: template.key,
      title: template.title,
      dueOn: shiftWeddingDate(weddingDate, template.months, template.days),
    }))
    .sort((a, b) => a.dueOn.localeCompare(b.dueOn));
}

export type RetroPeriod = "late" | "week" | "month" | "later" | "done";

export function retroPeriod(dueOn: string, done: boolean, today: string): RetroPeriod {
  if (done) return "done";
  if (dueOn < today) return "late";
  if (dueOn <= addDays(today, 7)) return "week";
  if (dueOn <= addDays(today, 31)) return "month";
  return "later";
}

/** Prochaine tâche à venir, sinon la plus en retard, marquée comme telle. */
export function nextPreparation(
  tasks: readonly { title: string; dueOn: string; done: boolean }[],
  today: string,
): { title: string; dueOn: string; late: boolean } | null {
  const open = tasks.filter((task) => !task.done);
  const upcoming = open.filter((task) => task.dueOn >= today).sort((a, b) => a.dueOn.localeCompare(b.dueOn));
  if (upcoming[0]) return { title: upcoming[0].title, dueOn: upcoming[0].dueOn, late: false };
  const late = open.filter((task) => task.dueOn < today).sort((a, b) => a.dueOn.localeCompare(b.dueOn));
  if (!late[0]) return null;
  return { title: late[0].title, dueOn: late[0].dueOn, late: true };
}

export function templateDueUpdates(
  tasks: readonly { id: string; sourceKey: string | null; dueOn: string; done: boolean }[],
  drafts: readonly { key: string; dueOn: string }[],
): { id: string; dueOn: string }[] {
  const byKey = new Map(drafts.map((draft) => [draft.key, draft.dueOn]));
  return tasks.flatMap((task) => {
    if (!task.sourceKey || task.done) return [];
    const dueOn = byKey.get(task.sourceKey);
    if (!dueOn || dueOn === task.dueOn) return [];
    return [{ id: task.id, dueOn }];
  });
}

export function retroProgress(tasks: readonly { done: boolean }[]): { done: number; total: number } {
  return { done: tasks.filter((task) => task.done).length, total: tasks.length };
}

export function tradesFromDirectory(rows: readonly { member_role: string; category: string | null }[]): string[] {
  return [
    ...new Set(
      rows
        .filter((row) => row.member_role === "vendor" && row.category && isVendorCategory(row.category))
        .map((row) => row.category as string),
    ),
  ];
}
