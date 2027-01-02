import type { Metadata } from "next";
import { connection } from "next/server";
import Link from "next/link";
import { MqBack } from "@/components/studio/mq-back";
import { signOut } from "@/server/actions/auth";
import { requireSession } from "@/server/session";
import { VendorAvatar } from "@/components/vendor/vendor-avatar";
import { vendorAvatarName } from "@/lib/domain/vendor-avatar";
import { CoupleShareSettings } from "@/components/wedding/couple-share-settings";
import { displayedVendorPlan, planLabel } from "@/lib/domain/plans";
import { testerBadgeText } from "@/lib/domain/beta-testers";
import { createClient } from "@/lib/supabase/server";
import { nextDocumentSequence } from "@/lib/domain/finance";
import { legalFormLabel } from "@/lib/domain/company-profile";
import { loadDocumentSettings } from "@/server/document-settings";
import { loadVendorCatalog } from "@/server/offer-catalog";
import { isOfferOption } from "@/lib/domain/offer-options";
import { AgentRename } from "@/components/studio/agent-rename";
import { loadAgentNames } from "@/server/agent-names";
import {
  CompanyForm,
  DocumentsForm,
  NotifyForm,
  OffersPanel,
  PaymentsForm,
  SecurityForm,
  SubscriptionPanel,
} from "@/components/settings/reglages-forms";
import { TeamInviteForm } from "@/app/(chrome)/reglages/extras";
import { TruePriceCalculator } from "@/components/settings/true-price-calculator";
import { ReferralPanel } from "@/components/settings/referral-panel";
import { loadTruePriceInputs } from "@/server/actions/true-price";
import { paymentsOpenFor, stripeTestMode } from "@/server/stripe";
import { CalendarSyncPanel } from "@/components/settings/calendar-sync-panel";
import { calendarFeedUrl, publicCalendarOrigin } from "@/lib/domain/calendar-feed";
import { siteUrl } from "@/lib/env";
import { requestSiteUrl } from "@/lib/site-origin";

export const metadata: Metadata = { title: "Réglages" };
export const dynamic = "force-dynamic";
export const revalidate = 0;

const ROWS = [
  { group: "Entreprise", href: "/reglages?v=entreprise", label: "Profil et entreprise", detail: "Statut, SIREN, TVA, adresse, logo" },
  { group: "Entreprise", href: "/reglages?v=formules", label: "Mes formules", detail: "Formules du premier rendez-vous" },
  { group: "Entreprise", href: "/reglages?v=produits", label: "Mes produits", detail: "Albums, tirages, coffrets" },
  { group: "Activité", href: "/reglages?v=documents", label: "Réglages des documents", detail: "Numérotation, mentions, conditions générales" },
  { group: "Activité", href: "/reglages?v=paiements", label: "Paiements", detail: "Stripe, acompte par défaut" },
  { group: "Activité", href: "/reglages?v=agenda", label: "Synchroniser avec mon agenda", detail: "Lien privé pour Google Agenda, Apple Calendrier et Outlook" },
  { group: "Activité", href: "/reglages?v=notifications", label: "Notifications", detail: "E-mails, notifications dans l'application" },
  { group: "Activité", href: "/reglages?v=equipe", label: "Équipe et second shooter", detail: "Assistant, renforts" },
  { group: "Activité", href: "/reglages?v=import", label: "Importer", detail: "CSV clients, devis, galeries par lot" },
  { group: "Activité", href: "/reglages?v=relances", label: "Relances automatiques", detail: "Acompte, solde, questionnaire, galerie" },
  { group: "Compte", href: "/reglages?v=abonnement", label: "Abonnement et factures", detail: "Formule Ringlink et factures" },
  { group: "Compte", href: "/reglages?v=donnees", label: "Données et RGPD", detail: "Export, suppression, consentements, sous-traitants" },
  { group: "Compte", href: "/reglages?v=securite", label: "Sécurité", detail: "Mot de passe, sessions" },
  { group: "Compte", href: "/reglages?v=agent", label: "Agent", detail: "Prénoms des assistantes IA" },
];

function euros(cents: number | null) {
  if (cents == null) return "—";
  return `${(cents / 100).toLocaleString("fr-FR")} €`;
}

function priceInput(cents: number | null) {
  if (cents == null) return "";
  return (cents / 100).toLocaleString("fr-FR", { maximumFractionDigits: 2 });
}

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ v?: string; focus?: string; session_id?: string; portail?: string }>;
}) {
  await connection();
  const session = await requireSession();
  const query = await searchParams;
  let cancelAt: string | null = null;
  let syncedInterval: "month" | "year" | null = null;
  let syncedAmount: number | null = null;
  let syncedDiscount: number | null = null;
  if (query.v === "abonnement" && session.vendor && paymentsOpenFor({ email: session.email ?? session.profile.email, isAdmin: session.isAdmin })) {
    const { syncVendorBillingFromStripe } = await import("@/server/stripe-sync");
    const synced = await syncVendorBillingFromStripe({
      vendorId: session.vendor.id,
      customerId: session.billing?.stripe_customer_id ?? null,
      sessionId: query.session_id ?? null,
      email: session.email ?? session.profile.email,
    });
    cancelAt = synced.cancelAt;
    syncedInterval = synced.interval;
    syncedAmount = synced.snapshot?.amountCents ?? null;
    syncedDiscount = synced.snapshot?.discountPercent ?? null;
    const client = await createClient();
    const refreshed = await client.from("vendor_billing").select("*").eq("vendor_id", session.vendor.id).maybeSingle();
    if (refreshed.data) session.billing = refreshed.data;
  }
  const view = query.v === "profil" ? "entreprise" : query.v;
  const supabase = await createClient();
  if (query.v === "agenda") {
    await supabase.rpc("ensure_calendar_feed");
  }
  const { data: feed } = await supabase.from("calendar_feeds").select("token, revoked_at").eq("user_id", session.userId).maybeSingle();
  const stripeConnected = Boolean(session.vendor?.stripe_account_id);
  const agendaActive = Boolean(feed?.token && !feed.revoked_at);
  const vendor = session.profile.role === "vendor";

  if (view) {
    const title = ROWS.find((row) => row.href.endsWith(`v=${view}`))?.label || "Réglages";
    const subtitle =
      view === "entreprise"
        ? "Ces informations sont reprises sur vos devis, factures et votre vitrine."
        : view === "documents"
          ? "Numérotation, mentions et conditions de vos devis et factures."
          : view === "donnees"
            ? "Vos données, celles de vos couples, et vos choix."
            : view === "abonnement"
              ? "Votre formule Ringlink et vos factures d’abonnement."
              : view === "securite"
                ? "Protégez l’accès à votre compte."
                : view === "formules"
                  ? "Les formules proposées aux couples, reprises dans les devis."
                  : view === "produits"
                    ? "Les options et produits ajoutés à une formule ou commandés après la livraison."
                    : view === "paiements"
                      ? "Encaissement des acomptes et du solde par les couples."
                      : view === "agenda"
                        ? ""
                        : view === "equipe"
                          ? "Un assistant voit les mariages de l’activité. Les devis et les factures restent chez vous."
                          : "";

    let body: React.ReactNode = null;
    if (vendor && session.vendor && (view === "entreprise" || view === "documents" || view === "formules" || view === "produits" || view === "paiements")) {
      const [{ data: identity }, settings, { data: offers }, { data: quotes }, { data: invoices }] = await Promise.all([
        supabase.from("vendor_billing_identity").select("*").eq("vendor_id", session.vendor.id).maybeSingle(),
        loadDocumentSettings(session.vendor.id),
        supabase.from("vendor_offers").select("id, title, description, price_cents").eq("vendor_id", session.vendor.id).order("sort_order"),
        supabase.from("quotes").select("number").eq("vendor_id", session.vendor.id).order("number", { ascending: false }).limit(1),
        supabase.from("invoices").select("number, title, amount_cents").eq("vendor_id", session.vendor.id),
      ]);
      const siret = identity?.siret ?? "";
      const year = new Date().getFullYear();
      if (view === "entreprise") {
        body = (
          <CompanyForm
            userId={session.userId}
            logoPath={session.vendor.logo_path}
            businessName={session.vendor.business_name}
            fullName={session.profile.full_name}
            legalForm={settings.legalForm}
            siren={siret.replace(/\s/g, "").slice(0, 9)}
            siret={siret}
            vatFranchise={identity?.vat_exempt !== false}
            vatNumber={(identity as { vat_number?: string } | null)?.vat_number ?? ""}
            address={identity?.legal_address ?? ""}
            email={session.vendor.contact_email ?? session.profile.email}
            phone={session.vendor.contact_phone ?? ""}
            mediator={settings.mediator}
            mediatorWebsite={settings.mediatorWebsite}
            focusSiret={query.focus === "siret"}
          />
        );
      } else if (view === "documents") {
        body = (
          <DocumentsForm
            settings={settings}
            nextInvoice={`F-${year}-${String(nextDocumentSequence((invoices ?? []).map((row) => row.number))).padStart(3, "0")}`}
            nextQuote={`D-${year}-${String((quotes?.[0]?.number ?? 0) + 1).padStart(3, "0")}`}
            nextAvoir={`A-${year}-${String(nextDocumentSequence((invoices ?? []).map((row) => row.number))).padStart(3, "0")}`}
            statusLabel={legalFormLabel(settings.legalForm)}
          />
        );
      } else if (view === "formules" || view === "produits") {
        const catalog = view === "formules" ? await loadVendorCatalog(session.vendor.id) : null;
        const savedPrice = view === "formules" && session.vendor ? await loadTruePriceInputs(session.vendor.id) : null;
        const formulaRows = (catalog?.formulas ?? (offers ?? []).filter((offer) => !isOfferOption(offer))).map((offer) => ({
          id: offer.id,
          title: offer.title,
          priceCents: "priceCents" in offer ? (offer.priceCents ?? 0) : (offer.price_cents ?? 0),
        }));
        body = (
          <>
          {view === "formules" ? <TruePriceCalculator saved={savedPrice} formulas={formulaRows} /> : null}
          <OffersPanel
            kind={view}
            vatFranchise={settings.vatFranchise}
            vatMention={settings.vatMention}
            offers={(catalog?.formulas ?? (offers ?? []).filter((offer) => !isOfferOption(offer))).map((offer) => ({
              id: offer.id,
              title: offer.title,
              description: offer.description,
              price: "priceCents" in offer ? euros(offer.priceCents) : euros(offer.price_cents),
              priceValue: "priceCents" in offer ? priceInput(offer.priceCents) : priceInput(offer.price_cents),
            }))}
            options={(catalog?.options ?? []).map((option) => ({
              id: option.id,
              title: option.title,
              description: option.description,
              priceValue: priceInput(option.priceCents),
            }))}
          />
          </>
        );
      } else if (view === "paiements") {
        body = <PaymentsForm stripe={stripeConnected} depositPercent={settings.depositPercent} terms={identity?.payment_terms ?? ""} />;
      }
    } else if (view === "notifications") {
      const { NOTIFICATION_EVENTS } = await import("@/lib/domain/notifications");
      const { data: prefRows } = await supabase
        .from("notification_preferences" as never)
        .select("event_type, in_app, email")
        .eq("user_id", session.userId);
      const prefs = new Map(
        ((prefRows ?? []) as { event_type: string; in_app: boolean; email: boolean }[]).map((row) => [row.event_type, row]),
      );
      body = (
        <NotifyForm
          inApp={session.profile.notify_in_app}
          email={session.profile.notify_email}
          reminders={session.profile.notify_reminders}
          events={NOTIFICATION_EVENTS.filter((event) => event.audience === "both" || session.profile.role === "vendor").map((event) => ({
            id: event.id,
            label: event.label,
            inApp: prefs.get(event.id)?.in_app ?? true,
            email: prefs.get(event.id)?.email ?? true,
            lockedEmail: "lockedEmail" in event ? event.lockedEmail : false,
          }))}
        />
      );
    } else if (view === "agent" && session.vendor) {
      const assistants = await loadAgentNames(session.vendor.id);
      const { data: ai } = await supabase.from("vendor_ai_settings" as never).select("enabled").eq("vendor_id", session.vendor.id).maybeSingle();
      const { AiSettingsForm } = await import("@/components/settings/ai-settings-form");
      body = (
        <>
          <AiSettingsForm enabled={Boolean((ai as { enabled?: boolean } | null)?.enabled)} />
          <AgentRename names={assistants.names} ready={assistants.ready} />
        </>
      );
    } else if (view === "securite") {
      body = <SecurityForm />;
    } else if (view === "abonnement") {
      const plan = displayedVendorPlan(session.billing);
      const { settingsPriceLabel, subscriptionInterval } = await import("@/lib/domain/subscription-summary");
      const storedInterval = session.billing && "billing_interval" in session.billing ? session.billing.billing_interval : null;
      const interval = syncedInterval ?? subscriptionInterval(storedInterval);
      const discount = session.billing?.comped ? null : (syncedDiscount ?? session.billing?.discount_percent ?? null);
      const { listStripeInvoices } = await import("@/server/stripe");
      const invoices = session.billing?.stripe_customer_id ? await listStripeInvoices(session.billing.stripe_customer_id) : [];
      body = (
        <>
          <SubscriptionPanel
            plan={plan}
            price={session.billing?.comped ? "Offert" : settingsPriceLabel(plan, interval, discount, syncedAmount)}
            portalReady={paymentsOpenFor({ email: session.email ?? session.profile.email, isAdmin: session.isAdmin }) && Boolean(session.billing?.stripe_customer_id)}
            billingOpen={paymentsOpenFor({ email: session.email ?? session.profile.email, isAdmin: session.isAdmin })}
            testMode={stripeTestMode()}
            cancelAt={cancelAt ?? (session.billing && "cancel_at" in session.billing ? session.billing.cancel_at : null)}
            portalError={query.portail === "erreur"}
            invoices={invoices}
            planName={session.billing?.comped ? "Studio offert à vie" : undefined}
            testerNote={
              session.billing && "beta_tester" in session.billing && session.billing.beta_tester && !session.billing.comped
                ? testerBadgeText(session.billing.tester_until)
                : session.billing?.comped
                  ? "Studio offert à vie. Les options payantes, comme une extension de stockage, restent facturées normalement."
                  : null
            }
          />
          {session.vendor ? <ReferralPanel /> : null}
        </>
      );
    } else if (view === "donnees") {
      body = (
        <div className="form" id="donnees">
          <div className="group">
            <h3>Mes données</h3>
            <div className="row">
              <div className="grow">
                Exporter mes données<small>Archive ZIP : couples, messages, documents, comptabilité, journal de l’agent</small>
              </div>
              <a className="btn small" href="/api/compte/export">
                Exporter
              </a>
            </div>
            <form action="/api/compte/suppression" method="post" className="row">
              <div className="grow">
                Supprimer mon compte<small>Export proposé avant la suppression. Les factures sont conservées le temps prévu par la loi.</small>
              </div>
              <button className="btn small" type="submit">
                Supprimer
              </button>
            </form>
          </div>
          <div className="group">
            <h3>Consentements</h3>
            <div className="row">
              <div className="grow">
                E-mails de nouveautés et conseils<small>Les e-mails nécessaires au service restent envoyés</small>
              </div>
              <button className="sw" type="button" role="switch" aria-checked={false} aria-label="E-mails de nouveautés et conseils" />
            </div>
            <div className="row">
              <div className="grow">
                Cookies de mesure d’audience<small>Aucun cookie publicitaire</small>
              </div>
              <button className="sw" type="button" role="switch" aria-checked={false} aria-label="Cookies de mesure d’audience" />
            </div>
            <div className="row">
              <div className="grow">
                Données clients utilisées pour entraîner un modèle d’IA<small>Désactivé par défaut</small>
              </div>
              <button className="sw" type="button" role="switch" aria-checked={false} aria-label="Données clients utilisées pour entraîner un modèle d’IA" />
            </div>
          </div>
          <div className="group">
            <h3>Durées de conservation</h3>
            <div className="row">
              <div className="grow">Factures et pièces comptables</div>
              <span className="end">10 ans</span>
            </div>
            <div className="row">
              <div className="grow">Devis, contrats et messages d’un mariage</div>
              <span className="end">5 ans après le mariage</span>
            </div>
            <div className="row">
              <div className="grow">Galeries livrées</div>
              <span className="end">12 mois, puis archivage ou suppression</span>
            </div>
            <div className="row">
              <div className="grow">Journal des actions de l’agent</div>
              <span className="end">12 mois</span>
            </div>
            <div className="row">
              <div className="grow">Compte supprimé</div>
              <span className="end">Effacé sous 30 jours, hors obligations légales</span>
            </div>
          </div>
          <div className="group">
            <h3>Sous-traitants</h3>
            <div className="row">
              <div className="grow">
                Vercel<small>Hébergement de l’application · fonctions à Paris</small>
              </div>
              <span className="end">États-Unis</span>
            </div>
            <div className="row">
              <div className="grow">
                Supabase<small>Base de données, connexion et fichiers · région Paris</small>
              </div>
              <span className="end">Singapour, États-Unis</span>
            </div>
            <div className="row">
              <div className="grow">
                Resend<small>Envoi des e-mails de service</small>
              </div>
              <span className="end">États-Unis</span>
            </div>
            <div className="row">
              <div className="grow">
                Stripe<small>Abonnement et paiements</small>
              </div>
              <span className="end">Irlande, États-Unis</span>
            </div>
            <div className="row">
              <div className="grow">
                Vercel AI Gateway et Google<small>Agent · Ringlink demande la non-conservation des données</small>
              </div>
              <span className="end">États-Unis</span>
            </div>
            <p className="fine" style={{ marginTop: 10 }}>
              Certains sous-traitants sont établis hors de l’Union européenne. Les transferts sont encadrés par les garanties prévues par le RGPD, détaillées dans la politique de confidentialité.
            </p>
          </div>
          <div className="group">
            <h3>Documents légaux</h3>
            <a className="row" href="/cgu">
              <div className="grow">Conditions générales d’utilisation</div>
              <span className="end">›</span>
            </a>
            <a className="row" href="/mentions-legales">
              <div className="grow">Mentions légales</div>
              <span className="end">›</span>
            </a>
            <a className="row" href="/confidentialite">
              <div className="grow">Politique de confidentialité</div>
              <span className="end">›</span>
            </a>
            <a className="row" href="/contact">
              <div className="grow">Contact</div>
              <span className="end">›</span>
            </a>
            <div className="row">
              <div className="grow">
                Registre des traitements<small>Traitements réalisés par Ringlink pour votre compte, exportable</small>
              </div>
              <a className="btn small" href="/api/compte/registre">
                Télécharger
              </a>
            </div>
          </div>
        </div>
      );
    } else if (view === "import") {
      body = (
        <p>
          <Link href="/reglages/import">Ouvrir l&apos;import</Link>
        </p>
      );
    } else if (view === "relances") {
      body = (
        <p>
          <Link href="/reglages/relances">Ouvrir les relances automatiques</Link>
        </p>
      );
    } else if (view === "agenda") {
      const token = feed?.token && !feed.revoked_at ? feed.token : "";
      body = (
        <CalendarSyncPanel
          url={
            token
              ? calendarFeedUrl(
                  publicCalendarOrigin({
                    requestOrigin: await requestSiteUrl(),
                    vercelEnv: process.env.VERCEL_ENV,
                    vercelUrl: process.env.VERCEL_URL,
                    siteUrl: siteUrl(),
                  }),
                  token,
                )
              : null
          }
        />
      );
    } else if (view === "equipe") {
      body = (
        <div className="form">
          <p className="fine">Invitez un assistant depuis cette page. Les devis et les factures restent chez vous.</p>
          <TeamInviteForm />
        </div>
      );
    }

    return (
      <div className="mq-reglages">
        <div className="wrap">
          <header className="top">
            <MqBack href="/reglages" label="Réglages" />
          </header>
          <div className="heading sub-head">
            <h1>{title}</h1>
            {subtitle ? <p>{subtitle}</p> : null}
          </div>
          {body}
          {!vendor ? <CoupleShareSettings /> : null}
        </div>
      </div>
    );
  }

  const groups = [...new Set(ROWS.map((row) => row.group))];
  return (
    <div className="mq-reglages">
      <div className="wrap">
        <header className="top">
          <MqBack href="/espace" label="Réglages" />
        </header>
        <div className="profile">
          <VendorAvatar
            className="logo"
            logoPath={vendor ? session.vendor?.logo_path : null}
            name={vendor ? vendorAvatarName(session.vendor?.business_name, session.profile.full_name) : session.profile.full_name || "Votre compte"}
          />
          <div>
            <h1>{session.profile.full_name || "Votre compte"}</h1>
            <p>{vendor ? session.vendor?.business_name || "Prestataire" : "Mariés"}</p>
          </div>
        </div>
        <div className="groups">
          {groups.map((group) => {
            const rows = ROWS.filter((row) => row.group === group && (vendor || row.group === "Compte"));
            if (rows.length === 0) return null;
            return (
            <div className="group" key={group}>
              <h3>{group}</h3>
              <div className="gl">
                {rows.map((row) => (
                  <Link className="row" key={row.href} href={row.href}>
                    <div className="grow">
                      {row.label}
                      {row.detail ? <small>{row.detail}</small> : null}
                    </div>
                    <span className="end">
                      {row.href === "/reglages?v=abonnement" ? planLabel(displayedVendorPlan(session.billing)) : null}
                      {row.href === "/reglages?v=paiements" ? (stripeConnected ? "Stripe connecté" : "Stripe non connecté") : null}
                      {row.href === "/reglages?v=agenda" ? (agendaActive ? "Activée" : "Inactive") : null}
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M9 6l6 6-6 6" />
                      </svg>
                    </span>
                  </Link>
                ))}
              </div>
            </div>
            );
          })}
          {!vendor ? <CoupleShareSettings /> : null}
          {session.isAdmin ? (
            <div className="group">
              <h3>Administration</h3>
              <div className="gl">
                <Link className="row" href="/admin">
                  <div className="grow">
                    Admin
                    <small>Visible uniquement pour l&apos;administrateur</small>
                  </div>
                  <span className="end">
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M9 6l6 6-6 6" />
                    </svg>
                  </span>
                </Link>
              </div>
            </div>
          ) : null}
          <div className="group">
            <div className="gl">
              <form action={signOut} data-allow-readonly="">
                <button className="row" type="submit" style={{ justifyContent: "center" }}>
                  Se déconnecter
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
