import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AccountNav } from "@/components/layout/account-nav";
import { BetaTesterInviteForm } from "@/components/admin/beta-tester-invite-form";
import { CopyInviteButton } from "@/components/admin/copy-invite-button";
import { Button, ButtonLink } from "@/components/ui/button";
import {
  betaInviteDisplayStatus,
  canCreateLifetimeInvite,
  lifetimeInviteUsed,
  lifetimePlacesLabel,
  testerInviteHref,
  testerPlacesLabel,
  testerPlacesTaken,
  type BetaInviteLike,
} from "@/lib/domain/beta-testers";
import { categoryLabel, isVendorCategory } from "@/lib/domain/categories";
import { siteUrl } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { revokeBetaTesterInvite } from "@/server/actions/beta-testers";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "Testeurs" };

const STATUS_LABEL = {
  creee: "créée",
  utilisee: "utilisée",
  expiree: "expirée",
  revoquee: "révoquée",
} as const;

type InviteRow = BetaInviteLike & {
  id: string;
  token: string;
  display_name: string;
  email: string | null;
  trade: string;
  note: string;
  created_at: string;
};

function InviteList({ invites }: { invites: InviteRow[] }) {
  return (
    <ul className="mt-4 divide-y divide-line">
      {invites.length === 0 ? <li className="py-3 text-sm text-muted">Aucune invitation.</li> : null}
      {invites.map((invite) => {
        const status = betaInviteDisplayStatus(invite);
        const link = `${siteUrl()}${testerInviteHref(invite.token)}`;
        return (
          <li key={invite.id} className="py-3 text-sm">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-medium">{invite.display_name || "Sans nom"}</p>
                <p className="text-muted">
                  {[
                    STATUS_LABEL[status],
                    invite.email,
                    isVendorCategory(invite.trade) ? categoryLabel(invite.trade) : invite.trade,
                    invite.note,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {status === "creee" ? <CopyInviteButton value={link} label="Copier le lien" /> : null}
                {status === "creee" ? (
                  <form action={revokeBetaTesterInvite}>
                    <input type="hidden" name="invite_id" value={invite.id} />
                    <Button type="submit" variant="danger">
                      Révoquer
                    </Button>
                  </form>
                ) : null}
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export default async function AdminTestersPage() {
  const session = await requireSession();
  if (!session.isAdmin) redirect("/espace");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("beta_tester_invites" as never)
    .select("id, token, display_name, email, trade, note, lifetime_studio, status, expires_at, used_at, revoked_at, created_at")
    .order("created_at", { ascending: false });
  const invites = ((data ?? []) as InviteRow[]) ?? [];
  const testers = invites.filter((invite) => !invite.lifetime_studio);
  const offered = invites.filter((invite) => invite.lifetime_studio);
  const taken = testerPlacesTaken(testers);
  const lifetimeUsed = lifetimeInviteUsed(offered);
  const missing = Boolean(error);

  return (
    <div className="mx-auto w-full max-w-5xl px-5 py-8">
      <AccountNav admin />
      <p className="text-xs font-medium text-gold-deep">Administration</p>
      <h1 className="mt-2 text-4xl font-semibold tracking-tight">Programme testeurs</h1>
      <p className="mt-2 text-sm text-muted">
        Créez un lien personnel, copiez-le et envoyez-le vous-même. L&apos;application n&apos;envoie aucun e-mail.
      </p>
      <p className="mt-3 text-sm font-medium">{testerPlacesLabel(taken)}</p>
      <p className="mt-1 text-sm text-muted">Accès offerts · {lifetimePlacesLabel(lifetimeUsed)}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <ButtonLink href="/admin/avis" variant="secondary">
          Avis
        </ButtonLink>
        <ButtonLink href="/admin" variant="secondary">
          Prestataires
        </ButtonLink>
      </div>
      {missing ? (
        <p className="mt-6 text-sm text-muted">La migration du programme testeurs n&apos;est pas encore appliquée.</p>
      ) : null}
      <div className="mt-8 grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        <section className="rounded-3xl border border-line bg-paper p-5">
          <h2 className="text-lg font-semibold tracking-tight">Nouvelle invitation</h2>
          <p className="mt-2 text-sm leading-6 text-muted">Lien à usage unique, valable 30 jours s&apos;il n&apos;est pas utilisé.</p>
          <div className="mt-4">
            <BetaTesterInviteForm disabled={taken >= 20 || missing} lifetimeDisabled={!canCreateLifetimeInvite(offered) || missing} />
          </div>
        </section>
        <section className="rounded-3xl border border-line bg-paper p-5">
          <h2 className="text-lg font-semibold tracking-tight">Invitations</h2>
          <InviteList invites={testers} />
        </section>
      </div>
      <section className="mt-8 rounded-3xl border border-line bg-paper p-5">
        <h2 className="text-lg font-semibold tracking-tight">Accès offerts</h2>
        <p className="mt-2 text-sm text-muted">Studio offert à vie · {lifetimePlacesLabel(lifetimeUsed)}</p>
        <InviteList invites={offered} />
      </section>
    </div>
  );
}
