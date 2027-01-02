import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { subscriptionGate, trialReadOnlyApplies, vendorAccess } from "@/lib/domain/billing";
import { formatLongDate } from "@/lib/domain/format";
import { readonlyUntil, trialBannerText, trialDaysLeft, trialPhase } from "@/lib/domain/trial-lifecycle";
import { TESTER_FOUNDERS_CLAUSE, testerReminderDue } from "@/lib/domain/beta-testers";
import { ReadOnlyGuard } from "@/components/layout/read-only-guard";
import { TrialChromeOffset } from "@/components/layout/trial-chrome-offset";
import { vendorCanWrite } from "@/lib/domain/read-only";
import { getSession } from "@/server/session";
import { Suspense } from "react";

export async function BillingGate({ children }: { children: React.ReactNode }) {
  const path = (await headers()).get("x-vow-path") ?? "";
  const session = await getSession();
  if (!session || session.profile.role !== "vendor") return children;

  const access = vendorAccess({
    role: "vendor",
    isAdmin: session.isAdmin,
    status: session.billing?.status ?? null,
    trialEndsAt: session.billing?.trial_ends_at ?? null,
    testerUntil: session.billing?.tester_until ?? null,
    trialStartedAt: session.billing && "trial_started_at" in session.billing ? session.billing.trial_started_at : null,
  });

  if (!access.allowed && subscriptionGate(path)) redirect("/abonnement");

  const started = session.billing && "trial_started_at" in session.billing ? session.billing.trial_started_at : null;
  const daysLeft = trialDaysLeft(started ?? null, session.billing?.trial_ends_at ?? null);
  const phase = trialPhase({ status: session.billing?.status ?? null, trialEndsAt: session.billing?.trial_ends_at ?? null });
  const endsOn = session.billing?.trial_ends_at ? formatLongDate(session.billing.trial_ends_at.slice(0, 10)) : "";
  const exportUntil = session.billing?.trial_ends_at ? formatLongDate(readonlyUntil(session.billing.trial_ends_at).toISOString().slice(0, 10)) : "";
  const banner = trialBannerText({ phase, daysLeft, endsOn, exportUntil });
  const showReadOnly = trialReadOnlyApplies(started);
  const desk = path === "/espace" || path.startsWith("/mariage/") || path === "/inscription/bienvenue";
  const testerUntil = session.billing?.tester_until ?? null;
  const testerBanner =
    session.billing && "beta_tester" in session.billing && session.billing.beta_tester && testerReminderDue(testerUntil)
      ? `Votre accès testeur se termine le ${testerUntil ? formatLongDate(testerUntil.slice(0, 10)) : ""}. ${TESTER_FOUNDERS_CLAUSE} Rien n'est prélevé automatiquement.`
      : null;
  const notice = testerBanner ? (
      <p className="rl-trial px-5 py-2 text-center text-sm text-muted">{testerBanner}</p>
    ) : !desk && banner && access.reason !== "active" && access.reason !== "tester" && (phase === "trial" || showReadOnly) ? (
      <p className="rl-trial px-5 py-2 text-center text-sm text-muted">
        {banner}{" "}
        <Link href="/abonnement" className="text-ink underline">
          {phase === "trial" ? "Voir les formules" : "Choisir une formule"}
        </Link>
        {phase !== "trial" ? (
          <>
            {" · "}
            <Link href="/api/compte/export" className="text-ink underline">
              Exporter mes données
            </Link>
          </>
        ) : null}
      </p>
    ) : null;

  return (
    <>
      {notice}
      <TrialChromeOffset />
      <Suspense fallback={null}>
        <ReadOnlyGuard enabled={showReadOnly && !vendorCanWrite(access.reason)} />
      </Suspense>
      {children}
    </>
  );
}
