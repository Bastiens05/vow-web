import type { Metadata } from "next";
import Link from "next/link";
import { MqBack } from "@/components/studio/mq-back";
import { signOut } from "@/server/actions/auth";
import { requireSession } from "@/server/session";
import { CoupleShareSettings } from "@/components/wedding/couple-share-settings";
import { effectiveVendorPlan, planLabel } from "@/lib/domain/plans";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Réglages" };

const ROWS = [
  { group: "Entreprise", href: "/reglages?v=entreprise", label: "Profil et entreprise", detail: "Statut, SIREN, TVA, adresse, logo" },
  { group: "Entreprise", href: "/reglages?v=formules", label: "Mes formules", detail: "Formules du premier rendez-vous" },
  { group: "Entreprise", href: "/reglages?v=produits", label: "Mes produits", detail: "Albums, tirages, coffrets" },
  { group: "Activité", href: "/reglages?v=documents", label: "Réglages des documents", detail: "Numérotation, mentions, conditions générales" },
  { group: "Activité", href: "/reglages?v=paiements", label: "Paiements", detail: "Stripe, acompte par défaut" },
  { group: "Activité", href: "/reglages?v=agenda", label: "Agenda", detail: "Synchronisation ICS" },
  { group: "Activité", href: "/reglages?v=notifications", label: "Notifications", detail: "E-mails, notifications dans l'application" },
  { group: "Activité", href: "/reglages?v=equipe", label: "Équipe et second shooter", detail: "Assistant, renforts" },
  { group: "Activité", href: "/reglages?v=import", label: "Importer", detail: "Pixieset, CSV, zip, Google Drive" },
  { group: "Compte", href: "/abonnement", label: "Abonnement et factures Ringlink", detail: "" },
  { group: "Compte", href: "/reglages?v=donnees", label: "Données et RGPD", detail: "Export, suppression, consentements, sous-traitants" },
  { group: "Compte", href: "/reglages?v=securite", label: "Sécurité", detail: "Mot de passe, sessions" },
];

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ v?: string }> }) {
  const session = await requireSession();
  const view = (await searchParams).v;
  const supabase = await createClient();
  const { data: feed } = await supabase
    .from("calendar_feeds")
    .select("token, revoked_at")
    .eq("user_id", session.userId)
    .maybeSingle();
  const stripeConnected = Boolean(session.vendor?.stripe_account_id);
  const agendaActive = Boolean(feed?.token && !feed.revoked_at);
  const vendor = session.profile.role === "vendor";
  const initials = (session.profile.full_name || "R")
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  if (view) {
    return (
      <div className="mq-reglages">
        <div className="wrap">
          <header className="top">
            <MqBack href="/reglages" label="Réglages" />
          </header>
          <h1>{ROWS.find((row) => row.href.endsWith(`v=${view}`))?.label || "Réglages"}</h1>
          {view === "donnees" ? (
            <div id="donnees">
              <p>Export et suppression de vos données. Les factures restent conservées 10 ans.</p>
              <p>
                <a href="/api/compte/export">Exporter mes données</a>
              </p>
              <form action="/api/compte/suppression" method="post">
                <button type="submit">Demander la suppression</button>
              </form>
              <p>
                <a href="/cgu">CGU</a> · <a href="/confidentialite">Confidentialité</a> · <a href="/mentions-legales">Mentions légales</a>
              </p>
            </div>
          ) : null}
          {view === "import" ? (
            <p>
              <Link href="/reglages/import">Ouvrir l&apos;import</Link>
            </p>
          ) : null}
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
          <span className="logo">{initials}</span>
          <div>
            <h1>{session.profile.full_name || "Votre compte"}</h1>
            <p>{vendor ? session.vendor?.business_name || "Prestataire" : "Mariés"}</p>
          </div>
        </div>
        <div className="groups">
          {groups.map((group) => (
            <div className="group" key={group}>
              <h3>{group}</h3>
              <div className="gl">
                {ROWS.filter((row) => row.group === group && (vendor || row.group === "Compte")).map((row) => (
                  <Link className="row" key={row.href} href={row.href}>
                    <div className="grow">
                      {row.label}
                      {row.detail ? <small>{row.detail}</small> : null}
                    </div>
                    <span className="end">
                      {row.href === "/abonnement" ? planLabel(effectiveVendorPlan(session.billing?.plan)) : null}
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
          ))}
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
              <form action={signOut}>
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
