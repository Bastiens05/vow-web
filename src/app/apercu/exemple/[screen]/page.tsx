import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { LogOut } from "lucide-react";
import { AgentWorkspace } from "@/components/studio/agent-workspace";
import { ComptaBoard } from "@/components/studio/compta-board";
import { StudioShell } from "@/components/studio/studio-shell";
import { UrssafBoard } from "@/components/studio/urssaf-board";
import { ValidationList } from "@/components/studio/validation-list";
import { Card } from "@/components/ui/card";
import { DayBoard } from "@/components/wedding/day-board";
import { VendorHomeScreen } from "@/components/wedding/vendor-home-screen";
import { LandingExampleSeed } from "@/components/marketing/landing-example-seed";
import { formatEuros } from "@/lib/domain/money";
import type { SlotView } from "@/server/data";
import "@/components/marketing/landing-immersive.css";

export const metadata: Metadata = { title: "Exemple", robots: { index: false, follow: false } };

const SCREENS = ["accueil", "agent", "dossiers", "compta", "galerie", "marketing", "messages", "couple"] as const;
type Screen = (typeof SCREENS)[number];

const PROFILE = {
  legalStatus: "auto_entreprise" as const,
  urssafNature: "liberal" as const,
  vatFranchise: true,
  hasAccountant: false,
};

const SLOTS: SlotView[] = [
  slot("prep", "Préparatifs", "11:00", "Suite des mariés", true),
  slot("ceremonie", "Cérémonie", "15:00", "Château de Vayres", true),
  slot("photos", "Photos de groupe", "16:15", "Parc", false),
  slot("vin", "Vin d'honneur", "17:00", "Terrasse", false),
  slot("diner", "Dîner", "20:00", "Orangerie", false),
  slot("danse", "Première danse", "22:30", "Orangerie", false),
];

const MESSAGES = [
  { id: "m1", author: "Camille Bernard", mine: false, body: "Bonjour, le devis signé est bien arrivé. Pouvez-vous confirmer l'heure d'arrivée samedi ?", time: "12 juin, 10:14" },
  { id: "m2", author: "Atelier Lumière", mine: true, body: "Oui. Nous arriverons vers 11 h pour les préparatifs.", time: "12 juin, 10:31" },
  { id: "m3", author: "Hugo Bernard", mine: false, body: "Parfait. Le déroulé du jour J est à jour, avec la première danse à 22 h 30.", time: "12 juin, 18:02" },
  { id: "m4", author: "Atelier Lumière", mine: true, body: "C'est noté. La galerie sera publiée dans votre espace dès que le travail sera terminé.", time: "12 juin, 18:20" },
];

function slot(id: string, title: string, startsAt: string, place: string, ready: boolean): SlotView {
  return {
    id,
    title,
    startsAt,
    place,
    notes: "",
    sortOrder: 0,
    createdAt: startsAt,
    comments: [],
    assigneeIds: [],
    ready,
  };
}

function isScreen(value: string): value is Screen {
  return (SCREENS as readonly string[]).includes(value);
}

export default async function LandingExamplePage({ params }: { params: Promise<{ screen: string }> }) {
  if (process.env.NODE_ENV !== "development" && process.env.SCREENSHOT_PREVIEWS !== "true") notFound();
  const { screen } = await params;
  if (!isScreen(screen)) notFound();

  return (
    <div className="rl-example-capture min-h-dvh bg-[var(--vow-bg)] text-ink">
      {screen === "couple" ? null : (
        <p className="rl-trial border-b border-line px-5 py-2 text-center text-sm text-muted">
          Essai en cours · 13 jours restants. <span className="text-ink underline">Voir l&apos;offre</span>
        </p>
      )}
      <div className="rl-app-header">
        <div className="rl-app-header-start">
          {screen === "accueil" ? null : (
            <span className="rl-app-header-back">
              <span className="rl-space-back">←</span>
            </span>
          )}
          <span className="rl-wordmark">RINGLINK</span>
        </div>
        <div className="rl-app-header-actions">
          <p className="rl-example-badge">Exemple</p>
          <span className="rl-desktop-signout">
            <button type="button" tabIndex={-1} aria-hidden>
              <LogOut className="rl-signout-icon" aria-hidden />
              <span className="rl-signout-label">Se déconnecter</span>
            </button>
          </span>
        </div>
      </div>
      {screen === "accueil" ? null : (
        <div className="rl-space-back-slot rl-space-back-desktop">
          <span className="rl-space-back">←</span>
        </div>
      )}
      {screen === "accueil" ? (
        <VendorHomeScreen name="Camille" upcomingCount={1} weddingId="exemple-camille-hugo" category="photographer" />
      ) : null}
      {screen === "agent" ? (
        <StudioShell
          eyebrow="Espace photographe et vidéaste"
          title="Agent"
          description="L'agent gère toute votre activité professionnelle, en permanence. Il agit en arrière-plan, prépare et enregistre. Vous validez avant tout envoi, toute déclaration ou tout paiement."
        >
          <LandingExampleSeed scenario="idle" />
          <Card className="mb-4">
            <h2 className="text-xl font-semibold tracking-tight">Activité en cours</h2>
            <p className="mt-2 text-sm leading-6 text-muted">
              Le suivi continue même quand vous êtes chez vous et que vous faites autre chose. Un mariage en cours ne l&apos;arrête pas.
            </p>
          </Card>
          <AgentWorkspace photo example />
        </StudioShell>
      ) : null}
      {screen === "dossiers" ? (
        <div className="mx-auto grid w-full max-w-3xl gap-4 px-5 py-8">
          <Card>
            <h2 className="text-3xl font-semibold tracking-tight">Devis et factures</h2>
            <p className="mt-1 text-sm text-muted">Camille Bernard et Hugo Bernard</p>
            <p className="mt-1 text-sm text-muted">Un numéro par prestataire. Le couple voit les montants, pas ceux des autres métiers.</p>
          </Card>
          <Card className="space-y-3">
            <p className="text-xs text-muted">D-2026-014</p>
            <h3 className="text-xl font-semibold">Reportage Camille & Hugo</h3>
            <p>{formatEuros(240000)} · Accepté</p>
            <p className="text-sm text-muted">Devis signé le 12 mars 2026. Atelier Lumière.</p>
          </Card>
          <Card className="space-y-2">
            <p className="text-xs text-muted">F-2026-021</p>
            <h3 className="text-xl font-semibold">Acompte reportage</h3>
            <p>{formatEuros(80000)} · Acquittée</p>
            <p className="text-sm">Reste à payer {formatEuros(0)}</p>
            <p className="text-sm text-muted">Client · Camille & Hugo</p>
          </Card>
          <Card className="space-y-2">
            <p className="text-xs text-muted">F-2026-028</p>
            <h3 className="text-xl font-semibold">Solde reportage</h3>
            <p>{formatEuros(160000)} · En attente</p>
            <p className="text-sm">Reste à payer {formatEuros(160000)}</p>
            <p className="text-sm text-muted">Client · Camille & Hugo</p>
          </Card>
        </div>
      ) : null}
      {screen === "compta" ? (
        <StudioShell
          eyebrow="Espace photographe et vidéaste"
          title="Comptabilité"
          description="Pièces, rapprochement, cotisations URSSAF et préparation de la déclaration. Rien n'est transmis."
        >
          <LandingExampleSeed scenario="recorded" />
          <ComptaBoard profile={PROFILE} />
          <section id="urssaf" className="mt-8 grid gap-4">
            <div>
              <p className="text-sm text-muted">Cotisations</p>
              <h2 className="mt-1 text-3xl font-semibold tracking-tight">URSSAF</h2>
            </div>
            <UrssafBoard profile={PROFILE} />
          </section>
        </StudioShell>
      ) : null}
      {screen === "galerie" ? (
        <div className="mx-auto grid w-full max-w-3xl gap-4 px-5 py-8">
          <Card>
            <h2 className="text-3xl font-semibold tracking-tight">Galerie</h2>
            <p className="mt-1 text-sm leading-6 text-muted">
              Publiez le travail terminé directement aux mariés. Les originaux restent en haute définition.
            </p>
            <p className="mt-4 text-sm">Tout télécharger · 4 fichiers</p>
          </Card>
          <Card className="space-y-3">
            <h3 className="text-xl font-semibold">Reportage Camille & Hugo</h3>
            <p className="text-sm text-muted">19 juin 2027 · Publié aux mariés</p>
            <ul className="grid grid-cols-2 gap-3">
              {[
                ["/hero/couple-card.jpg", "ceremonie.jpg"],
                ["/hero/photographe-action.jpg", "preparatifs.jpg"],
                ["/hero/venue-golden.jpg", "vin-honneur.jpg"],
                ["/hero/lieu.jpg", "soiree.jpg"],
              ].map(([src, name]) => (
                <li key={name} className="overflow-hidden rounded-2xl border border-line">
                  <Image src={src} alt="" width={640} height={420} className="h-28 w-full object-cover md:h-36" />
                  <p className="px-3 py-2 text-sm">{name}</p>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      ) : null}
      {screen === "marketing" ? (
        <StudioShell
          eyebrow="Espace photographe et vidéaste"
          title="Marketing"
          description="Contenus pour les réseaux, préparés par l'agent puis validés par vous."
        >
          <Card className="mb-4">
            <h2 className="text-xl font-semibold tracking-tight">Droit à l&apos;image</h2>
            <ul className="mt-3 grid gap-2 text-sm leading-6 text-muted">
              <li>L&apos;accord des mariés ne couvre pas les invités reconnaissables.</li>
              <li>Un enfant demande l&apos;accord écrit de ses parents.</li>
              <li>Rien n&apos;est publié avant votre validation.</li>
            </ul>
          </Card>
          <ValidationList
            items={[
              {
                id: "post",
                title: "Publication préparée",
                detail: "L'agent a préparé un texte et une sélection de photos pour Camille & Hugo. Rien n'est publié.",
              },
              {
                id: "story",
                title: "Story du mariage",
                detail: "Le brouillon reste ici tant que les droits à l'image ne sont pas vérifiés.",
              },
            ]}
            actionLabel="Valider le brouillon"
          />
        </StudioShell>
      ) : null}
      {screen === "messages" ? (
        <div className="mx-auto w-full max-w-5xl px-4 py-6">
          <div className="overflow-hidden rounded-[28px] border border-line bg-paper md:grid md:h-[calc(100dvh-8rem)] md:grid-cols-[300px_minmax(0,1fr)]">
            <aside className="hidden min-h-0 flex-col border-line md:flex md:border-r">
              <div className="px-5 pb-3 pt-5">
                <h2 className="text-3xl font-semibold tracking-tight text-ink">Messages</h2>
                <p className="mt-1 text-sm leading-6 text-ink">Échanges avec vos prestataires et partenaires</p>
              </div>
              <div className="px-3 pb-4">
                <div className="flex items-center gap-3 rounded-2xl bg-accent-soft px-3 py-3">
                  <span className="flex h-14 w-14 items-center justify-center rounded-full bg-accent-soft text-base font-medium">CH</span>
                  <span>
                    <span className="block text-base font-medium">Camille & Hugo</span>
                    <span className="block text-sm text-ink/80">C&apos;est noté. La galerie…</span>
                  </span>
                </div>
              </div>
            </aside>
            <section className="flex min-h-[70dvh] flex-col">
              <div className="flex items-center gap-3 border-b border-line px-4 py-3">
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-accent-soft text-base font-medium">CH</span>
                <div>
                  <p className="text-lg font-medium">Camille & Hugo</p>
                  <p className="text-sm">Mariés</p>
                </div>
              </div>
              <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-4 py-4">
                {MESSAGES.map((message) => (
                  <article key={message.id} className={`flex max-w-[85%] ${message.mine ? "ml-auto" : "mr-auto"}`}>
                    <div>
                      <div
                        className={
                          message.mine
                            ? "rounded-[24px] bg-accent px-4 py-3 text-white"
                            : "rounded-[24px] border border-white/70 bg-white/75 px-4 py-3 text-ink"
                        }
                      >
                        {message.mine ? null : <p className="mb-1 text-sm font-medium">{message.author}</p>}
                        <p className="text-base leading-7">{message.body}</p>
                      </div>
                      <p className={`mt-1 text-xs ${message.mine ? "text-right" : ""}`}>{message.time}</p>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          </div>
        </div>
      ) : null}
      {screen === "couple" ? (
        <div className="mx-auto grid w-full max-w-3xl gap-4 px-5 py-8">
          <div>
            <p className="text-sm text-muted">Camille & Hugo · 19 juin 2027</p>
            <h1 className="mt-1 text-4xl font-semibold tracking-tight">Jour J</h1>
            <p className="mt-2 text-sm leading-6 text-muted">Le déroulé reste partagé avec les prestataires.</p>
          </div>
          <DayBoard weddingId="exemple-camille-hugo" slots={SLOTS} canControl={false} userId="exemple-couple" />
        </div>
      ) : null}
    </div>
  );
}
