import Link from "next/link";
import {
  CalendarDays,
  ChevronRight,
  FileText,
  Folder,
  MapPin,
  MessageCircle,
  Settings,
  Shield,
  Users,
  UserPlus,
  Clock,
  type LucideIcon,
} from "lucide-react";

export type TeslaAction = { href: string; label: string; icon: LucideIcon };
export type TeslaRow = { href: string; label: string; detail: string; icon: LucideIcon };

export function TeslaWeddingHome({
  photo = "/images/fond-chateau-mariage.webp",
  actions,
  rows,
}: {
  photo?: string;
  actions: TeslaAction[];
  rows: TeslaRow[];
}) {
  return (
    <div className="mx-auto w-full max-w-[720px] pb-8">
      <div className="relative h-[42vh] min-h-[240px] overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo} alt="" className="h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[var(--vow-bg)]" />
      </div>
      <div className="grid grid-cols-4 gap-2 px-4 pt-2">
        {actions.map((action) => {
          const Icon = action.icon;
          return (
            <Link key={action.href + action.label} href={action.href} className="flex flex-col items-center gap-2 py-3 text-center text-ink">
              <Icon className="h-6 w-6" strokeWidth={1.6} aria-hidden />
              <span className="text-[11px] font-medium leading-4 text-muted">{action.label}</span>
            </Link>
          );
        })}
      </div>
      <ul className="mt-2 px-2">
        {rows.map((row) => {
          const Icon = row.icon;
          return (
            <li key={row.href + row.label}>
              <Link href={row.href} className="flex min-h-[4.25rem] items-center gap-4 px-3 py-3 text-ink">
                <Icon className="h-5 w-5 shrink-0" strokeWidth={1.6} aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="block text-[17px] font-medium leading-5 tracking-[-0.01em]">{row.label}</span>
                  <span className="mt-1 block truncate text-[13px] font-normal text-muted">{row.detail}</span>
                </span>
                <ChevronRight className="h-5 w-5 shrink-0 text-muted" strokeWidth={1.6} aria-hidden />
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function weddingTeslaModel(input: {
  weddingId: string;
  role: "vendor" | "couple";
  dateLabel: string;
  venue: string;
  quoteDetail?: string;
  documentDetail?: string;
}) {
  const base = `/mariage/${input.weddingId}`;
  const place = input.venue || "Lieu à préciser";
  const actions: TeslaAction[] =
    input.role === "vendor"
      ? [
          { href: `${base}/inviter`, label: "Inviter", icon: UserPlus },
          { href: `${base}/messages`, label: "Messages", icon: MessageCircle },
          { href: `${base}/devis`, label: "Devis", icon: FileText },
          { href: `${base}/jour-j`, label: "Jour J", icon: Clock },
        ]
      : [
          { href: `${base}/messages`, label: "Messages", icon: MessageCircle },
          { href: `${base}/devis`, label: "Devis", icon: FileText },
          { href: `${base}/documents`, label: "Documents", icon: Folder },
          { href: `${base}/jour-j`, label: "Jour J", icon: Clock },
        ];
  const rows: TeslaRow[] = [
    { href: `${base}/deroulement`, label: "Déroulé", detail: input.dateLabel, icon: CalendarDays },
    { href: `${base}/devis`, label: "Devis & factures", detail: input.quoteDetail || "Aucun devis en attente", icon: FileText },
    { href: `${base}/documents`, label: "Documents", detail: input.documentDetail || "Pièces du mariage", icon: Folder },
    { href: `${base}/equipe`, label: "Équipe prestataires", detail: "Contacts du mariage", icon: Users },
    { href: `${base}/pratique`, label: "Lieux & accès", detail: place, icon: MapPin },
    {
      href: input.role === "couple" ? `${base}/coffre` : "/coffre-fort",
      label: "Coffre-fort",
      detail: "Pièces utiles",
      icon: Shield,
    },
    {
      href: "/reglages",
      label: input.role === "vendor" ? "Réglages & abonnement" : "Réglages",
      detail: "Compte et préférences",
      icon: Settings,
    },
  ];
  return { actions, rows };
}
