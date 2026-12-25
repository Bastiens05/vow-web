import { notFound } from "next/navigation";
import { messagesListHref, threadBackHref } from "@/lib/domain/messages-nav";

const WEDDING = "11111111-1111-4111-8111-111111111111";

export default async function MessagerieApercu({
  searchParams,
}: {
  searchParams: Promise<{ role?: string; ecran?: string }>;
}) {
  if (process.env.NODE_ENV === "production") notFound();
  const query = await searchParams;
  const role = query.role === "couple" ? "couple" : "vendor";
  const screen = query.ecran === "liste" || query.ecran === "dossier" ? query.ecran : "fil";
  const listHref = messagesListHref({
    role,
    actingAsCouple: false,
    primaryWeddingId: role === "couple" ? WEDDING : null,
    openedWeddingId: WEDDING,
  });
  const backHref = threadBackHref({ role, actingAsCouple: false, weddingId: WEDDING });
  const here = (ecran: string) => `/apercu/messagerie?role=${role}&ecran=${ecran}`;
  const threads =
    role === "vendor"
      ? [
          { name: "Léa & Hugo", detail: "Mariés" },
          { name: "Inès & Marc", detail: "Mariés" },
        ]
      : [
          { name: "Atelier Lumière", detail: "Photographe" },
          { name: "Table & Vin", detail: "Traiteur" },
        ];
  const openName = role === "vendor" ? "Léa & Hugo" : "Atelier Lumière";

  return (
    <div className="min-h-dvh bg-ivory pb-24 text-ink">
      {screen === "dossier" ? (
        <main className="px-5 pt-8">
          <p className="text-sm text-muted">Dossier</p>
          <h1 className="mt-1 text-3xl font-medium">Léa & Hugo</h1>
          <p className="mt-3 text-sm text-muted">Le mariage est ouvert. L&apos;onglet Messages doit montrer la liste.</p>
        </main>
      ) : null}
      {screen === "liste" ? (
        <main className="px-5 pt-8">
          <h1 className="text-3xl font-medium">Messages</h1>
          <p className="mt-1 text-sm text-muted">{role === "vendor" ? "Toutes les conversations" : "Échanges avec vos prestataires"}</p>
          <ul className="mt-6 space-y-2">
            {threads.map((thread) => (
              <li key={thread.name}>
                <a href={here("fil")} className="flex min-h-14 items-center rounded-[12px] px-1">
                  <span className="text-base font-medium">{thread.name}</span>
                  <span className="ml-2 text-sm text-muted">{thread.detail}</span>
                </a>
              </li>
            ))}
          </ul>
        </main>
      ) : null}
      {screen === "fil" ? (
        <main>
          <header className="flex items-center gap-2 border-b border-line px-1 pt-2">
            <a href={here("liste")} data-production-href={backHref} className="inline-flex h-11 w-11 items-center justify-center text-ink" aria-label="Retour aux messages">
              ‹
            </a>
            <div>
              <h1 className="text-base font-medium">{openName}</h1>
              <p className="text-sm text-muted">{role === "vendor" ? "Mariés" : "Photographe"}</p>
            </div>
          </header>
          <p className="px-5 py-6 text-sm text-muted">Discussion ouverte.</p>
          <label className="mx-5 block text-sm">
            Écrire
            <input className="mt-1 h-11 w-full rounded-[12px] border border-line px-3" name="message" readOnly />
          </label>
        </main>
      ) : null}
      <nav aria-label="Navigation" className="fixed inset-x-0 bottom-0 flex border-t border-line bg-ivory px-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1">
        <a href={here("dossier")} className="flex min-h-[3.25rem] flex-1 flex-col items-center justify-center text-xs text-muted">
          Accueil
        </a>
        <a
          href={here("liste")}
          data-production-href={listHref}
          className="flex min-h-[3.25rem] flex-1 flex-col items-center justify-center text-xs font-medium text-ink"
        >
          Messages
        </a>
        <span className="flex min-h-[3.25rem] flex-1 flex-col items-center justify-center text-xs text-muted">Profil</span>
      </nav>
    </div>
  );
}
