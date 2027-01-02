import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LogOut } from "lucide-react";
import { Card } from "@/components/ui/card";
import { DayBoard } from "@/components/wedding/day-board";
import { VendorHomeScreen } from "@/components/wedding/vendor-home-screen";
import { ClientImportWizard } from "@/components/settings/client-import-wizard";
import { FollowupSettings } from "@/components/settings/followup-settings";
import { PixiesetImport } from "@/components/wedding/pixieset-import";
import { defaultFollowupSettings } from "@/lib/domain/followups";
import { CopyrightAssignmentFields } from "@/components/wedding/copyright-assignment-fields";
import { formatEuros } from "@/lib/domain/money";
import type { SlotView } from "@/server/data";
import "@/components/marketing/landing-immersive.css";

export const metadata: Metadata = { title: "Exemple", robots: { index: false, follow: false } };

const SCREENS = ["accueil", "agent", "dossiers", "compta", "galerie", "marketing", "messages", "couple", "import", "relances", "selection", "import-lot", "cession"] as const;
type Screen = (typeof SCREENS)[number];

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
      {screen === "accueil" ? null : <div className="rl-app-header">
        <div className="rl-app-header-start">
          <span className="rl-app-header-back">
            <span className="rl-space-back">←</span>
          </span>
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
      </div>}
      {screen === "accueil" ? (
        <VendorHomeScreen name="Camille" upcomingCount={1} weddingId="exemple-camille-hugo" category="photographer" />
      ) : null}
      {screen === "agent" ? (
        <div className="mx-auto grid w-full max-w-6xl gap-4 px-5 py-8" data-capture="agent">
          <div>
            <p className="text-sm font-medium text-accent">Espace photographe et vidéaste</p>
            <h1 className="mt-2 text-4xl font-semibold tracking-tight sm:text-5xl">Agent</h1>
            <p className="mt-3 max-w-3xl text-base leading-7">
              L&apos;agent gère toute votre activité professionnelle, en permanence. Il agit en arrière-plan, prépare et enregistre. Vous validez avant tout envoi, toute déclaration ou tout paiement.
            </p>
          </div>
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
            <Card>
              <p className="text-sm text-muted">État de l&apos;agent</p>
              <h2 className="mt-1 text-3xl font-semibold tracking-tight">Il prépare. Vous validez.</h2>
              <p className="mt-3 text-sm leading-6 text-muted">Les brouillons restent ici jusqu&apos;à votre validation. Rien n&apos;est envoyé, déclaré ou payé.</p>
              <dl className="mt-5 grid grid-cols-3 gap-3 text-center">
                <div>
                  <dt className="text-sm text-muted">À valider</dt>
                  <dd className="mt-1 text-3xl">3</dd>
                </div>
                <div>
                  <dt className="text-sm text-muted">Validé</dt>
                  <dd className="mt-1 text-3xl">5</dd>
                </div>
                <div>
                  <dt className="text-sm text-muted">Comptes</dt>
                  <dd className="mt-1 text-3xl">2</dd>
                </div>
              </dl>
            </Card>
            <Card>
              <p className="text-sm text-muted">Activité en cours</p>
              <h2 className="mt-1 text-2xl font-semibold tracking-tight">Léa & Hugo</h2>
              <p className="mt-3 text-sm leading-6 text-muted">
                Le suivi continue même quand vous êtes chez vous. Un mariage en cours ne l&apos;arrête pas.
              </p>
            </Card>
          </div>
          <ul className="grid gap-3 md:grid-cols-3">
            {[
              ["Devis", "L'agent a préparé le devis du reportage Léa & Hugo."],
              ["Mail client", "L'agent a rédigé une réponse sur l'heure d'arrivée samedi."],
              ["Publication", "L'agent a préparé un texte et une sélection de photos."],
            ].map(([title, detail]) => (
              <li key={title}>
                <Card>
                  <p className="inline-flex rounded-full bg-accent-soft px-2 py-0.5 text-xs font-medium">IA</p>
                  <h2 className="mt-3 text-xl font-semibold tracking-tight">{title}</h2>
                  <p className="mt-2 text-sm leading-6 text-muted">{detail}</p>
                  <p className="mt-3 text-sm">Brouillon · rien n&apos;est envoyé</p>
                </Card>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {screen === "dossiers" ? (
        <div className="mx-auto grid w-full max-w-6xl gap-4 px-5 py-8" data-capture="dossiers">
          <Card>
            <h1 className="text-3xl font-semibold tracking-tight">Léa & Hugo</h1>
            <p className="mt-1 text-sm text-muted">Dossier du mariage · devis et factures</p>
            <p className="mt-1 text-sm text-muted">Un numéro par prestataire. Le couple voit les montants, pas ceux des autres métiers.</p>
          </Card>
          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="space-y-3">
              <p className="text-xs text-muted">D-2026-014</p>
              <h2 className="text-xl font-semibold">Reportage Léa & Hugo</h2>
              <p>{formatEuros(240000)} · Accepté</p>
              <p className="text-sm text-muted">Devis signé le 12 mars 2026. Atelier Lumière.</p>
            </Card>
            <Card className="space-y-2">
              <p className="text-xs text-muted">F-2026-021</p>
              <h2 className="text-xl font-semibold">Acompte reportage</h2>
              <p>{formatEuros(80000)} · Acquittée</p>
              <p className="text-sm">Reste à payer {formatEuros(0)}</p>
              <p className="text-sm text-muted">Client · Léa & Hugo</p>
            </Card>
            <Card className="space-y-2">
              <p className="text-xs text-muted">F-2026-028</p>
              <h2 className="text-xl font-semibold">Solde reportage</h2>
              <p>{formatEuros(160000)} · En attente</p>
              <p className="text-sm">Reste à payer {formatEuros(160000)}</p>
              <p className="text-sm text-muted">Client · Léa & Hugo</p>
            </Card>
          </div>
        </div>
      ) : null}
      {screen === "compta" ? (
        <div className="mx-auto grid w-full max-w-6xl gap-4 px-5 py-8" data-capture="compta">
          <div>
            <p className="text-sm font-medium text-accent">Espace photographe et vidéaste</p>
            <h1 className="mt-2 text-4xl font-semibold tracking-tight sm:text-5xl">Comptabilité</h1>
            <p className="mt-3 max-w-3xl text-base leading-7">Pièces, rapprochement, cotisations URSSAF et préparation de la déclaration. Rien n&apos;est transmis.</p>
          </div>
          <div className="grid gap-4 lg:grid-cols-3">
            <Card>
              <p className="text-sm text-muted">Dossier du mois</p>
              <h2 className="mt-1 text-3xl font-semibold tracking-tight">Décembre 2026</h2>
              <p className="mt-3 text-sm leading-6 text-muted">Auto-entreprise. Franchise de TVA : oui. Expert-comptable : non.</p>
            </Card>
            <Card>
              <p className="text-sm text-muted">Encaissements</p>
              <p className="mt-2 text-3xl font-semibold tracking-tight">{formatEuros(480000)}</p>
              <p className="mt-2 text-sm text-muted">Acompte et solde Léa & Hugo</p>
            </Card>
            <Card>
              <p className="text-sm text-muted">Dépenses</p>
              <p className="mt-2 text-3xl font-semibold tracking-tight">{formatEuros(62000)}</p>
              <p className="mt-2 text-sm text-muted">Péage, location et fournitures</p>
            </Card>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <p className="text-sm text-muted">Pièces prêtes</p>
              <ul className="mt-3 grid gap-2 text-sm">
                <li>Relevé du compte professionnel</li>
                <li>Facture F-2026-021 · Léa & Hugo</li>
                <li>Ticket de péage A10 rapproché</li>
              </ul>
            </Card>
            <Card>
              <p className="text-sm text-muted">URSSAF</p>
              <h2 className="mt-1 text-2xl font-semibold tracking-tight">Déclaration préparée</h2>
              <p className="mt-3 text-sm leading-6 text-muted">Chiffre encaissé {formatEuros(480000)}. Rien n&apos;est déclaré ni payé sans votre validation.</p>
            </Card>
          </div>
        </div>
      ) : null}
      {screen === "galerie" ? (
        <div className="mx-auto grid w-full max-w-6xl gap-4 px-5 py-8" data-capture="galerie">
          <Card>
            <h1 className="text-3xl font-semibold tracking-tight">Galerie</h1>
            <p className="mt-1 text-sm leading-6 text-muted">
              Publiez le travail terminé directement aux mariés. Les originaux restent en haute définition.
            </p>
            <p className="mt-4 text-sm">Tout télécharger · 4 fichiers</p>
          </Card>
          <Card className="space-y-3">
            <h2 className="text-xl font-semibold">Reportage Léa & Hugo</h2>
            <p className="text-sm text-muted">19 juin 2027 · Publié aux mariés</p>
            <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {[
                ["/hero/couple-card.jpg", "ceremonie.jpg"],
                ["/hero/photographe-action.jpg", "preparatifs.jpg"],
                ["/hero/venue-golden.jpg", "vin-honneur.jpg"],
                ["/hero/lieu.jpg", "soiree.jpg"],
              ].map(([src, name]) => (
                <li key={name} className="overflow-hidden rounded-2xl border border-line">
                  <Image src={src} alt="" width={640} height={420} className="h-28 w-full object-cover md:h-40" />
                  <p className="px-3 py-2 text-sm">{name}</p>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      ) : null}
      {screen === "marketing" ? (
        <div className="mx-auto grid w-full max-w-6xl gap-4 px-5 py-8" data-capture="marketing">
          <div>
            <p className="text-sm font-medium text-accent">Espace photographe et vidéaste</p>
            <h1 className="mt-2 text-4xl font-semibold tracking-tight sm:text-5xl">Marketing</h1>
            <p className="mt-3 max-w-3xl text-base leading-7">Contenus pour les réseaux, préparés par l&apos;agent puis validés par vous.</p>
          </div>
          <div className="grid gap-4 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
            <Card>
              <h2 className="text-xl font-semibold tracking-tight">Droit à l&apos;image</h2>
              <ul className="mt-3 grid gap-2 text-sm leading-6 text-muted">
                <li>L&apos;accord des mariés ne couvre pas les invités reconnaissables.</li>
                <li>Un enfant demande l&apos;accord écrit de ses parents.</li>
                <li>Rien n&apos;est publié avant votre validation.</li>
              </ul>
            </Card>
            <div className="grid gap-3">
              {[
                ["Publication préparée", "L'agent a préparé un texte et une sélection de photos pour Léa & Hugo. Rien n'est publié."],
                ["Story du mariage", "Le brouillon reste ici tant que les droits à l'image ne sont pas vérifiés."],
              ].map(([title, detail]) => (
                <Card key={title}>
                  <p className="inline-flex rounded-full bg-accent-soft px-2 py-0.5 text-xs font-medium">IA</p>
                  <h2 className="mt-3 text-xl font-semibold tracking-tight">{title}</h2>
                  <p className="mt-2 text-sm leading-6 text-muted">{detail}</p>
                </Card>
              ))}
            </div>
          </div>
        </div>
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
        <div className="mx-auto grid w-full max-w-6xl gap-4 px-5 py-8">
          <div>
            <p className="text-sm text-muted">Camille & Hugo · 19 juin 2027</p>
            <h1 className="mt-1 text-4xl font-semibold tracking-tight">Jour J</h1>
            <p className="mt-2 text-sm leading-6 text-muted">Le déroulé reste partagé avec les prestataires.</p>
          </div>
          <DayBoard weddingId="exemple-camille-hugo" slots={SLOTS} canControl={false} userId="exemple-couple" />
        </div>
      ) : null}
      {screen === "import" ? <ClientImportWizard lastImport={null} /> : null}
      {screen === "relances" ? <FollowupSettings initial={defaultFollowupSettings()} /> : null}
      {screen === "import-lot" ? (
        <PixiesetImport
          weddings={[
            { id: "w1", title: "Léa & Hugo" },
            { id: "w2", title: "Camille & Noé" },
          ]}
        />
      ) : null}
      {screen === "cession" ? (
        <div className="mx-auto max-w-2xl px-5 py-8" style={{ background: "#f5f1e8", color: "#1f2a22", fontFamily: "Jost, sans-serif" }}>
          <h1>Cession de droits d&apos;auteur</h1>
          <p>L&apos;usage privé est inclus gratuitement. Seules les extensions sont facturées.</p>
          <CopyrightAssignmentFields
            authorName="Camille Laurent"
            companyName="Atelier Lumière"
            beneficiary="Léa Martin & Hugo Bernard"
            vatExempt
            vatNumber=""
            weddingLabel="leur mariage du 12 juin 2027"
          />
        </div>
      ) : null}
      {screen === "selection" ? (
        <div className="mk-page" style={{ background: "#f5f1e8", color: "#1f2a22", fontFamily: "Jost, sans-serif", padding: 32 }}>
          <p>
            <Link href="/galerie">Galerie</Link>
          </p>
          <h1>Ma sélection</h1>
          <p>Marquez les photos de l&apos;album. Le photographe fixe la limite. 12 / 40 favoris.</p>
          <p>Export Lightroom · IMG_1204.jpg · IMG_1218.jpg</p>
          <button type="button">Valider ma sélection</button>
        </div>
      ) : null}
    </div>
  );
}
