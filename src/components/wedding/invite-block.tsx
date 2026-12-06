import { invitationHidesContact } from "@/lib/domain/invitation-card";
import { listInvitations } from "@/server/data";
import { requireSession } from "@/server/session";
import { LinkInvite } from "@/components/wedding/link-invite";
import { requestSiteUrl } from "@/server/site-url";

export async function InviteBlock({
  weddingId,
  role,
  title,
  intro,
  emailLabel,
  submitLabel,
  withName = false,
  withTrade = false,
  quiet = false,
  secondEmail = false,
  summary,
}: {
  weddingId: string;
  role: "vendor" | "couple";
  title: string;
  intro: string;
  emailLabel: string;
  submitLabel: string;
  withName?: boolean;
  withTrade?: boolean;
  quiet?: boolean;
  secondEmail?: boolean;
  summary?: { title: string; date: string; venue: string };
}) {
  const session = await requireSession();
  const origin = await requestSiteUrl();
  const invitations = (await listInvitations(weddingId))
    .filter((row) => row.invited_by === session.userId && row.accepted_at === null)
    .map((row) => {
      const concealContact = invitationHidesContact({
        invitee_name: row.invitee_name,
        invitee_trade: row.invitee_trade,
        invite_source: row.invite_source,
      });
      return {
        id: row.id,
        invited_role: row.invited_role,
        invitee_name: row.invitee_name,
        invitee_trade: row.invitee_trade,
        token: row.token,
        concealContact,
        email: concealContact ? "" : row.email,
      };
    });
  return (
    <LinkInvite
      origin={origin}
      weddingId={weddingId}
      role={role}
      invitations={invitations}
      title={title}
      intro={intro}
      emailLabel={emailLabel}
      submitLabel={submitLabel}
      withName={withName}
      withTrade={withTrade}
      quiet={quiet}
      secondEmail={secondEmail}
      summary={summary}
    />
  );
}

export function AddVendorInvite({ weddingId }: { weddingId: string }) {
  return (
    <InviteBlock
      weddingId={weddingId}
      role="vendor"
      title="Ajouter un prestataire"
      intro="Un e-mail suffit. Le nom et le métier sont facultatifs. Le lien reste ici, et un message part si l'envoi est configuré."
      emailLabel="E-mail du prestataire"
      submitLabel="Ajouter un prestataire"
      withName
      withTrade
    />
  );
}

export function InviteCoupleBlock({
  weddingId,
  summary,
}: {
  weddingId: string;
  summary: { title: string; date: string; venue: string };
}) {
  return (
    <InviteBlock
      weddingId={weddingId}
      role="couple"
      title="Inviter le couple"
      intro="Le mariage est déjà créé. Indiquez un ou deux e-mails : chacun reçoit son invitation."
      emailLabel="E-mail du couple"
      submitLabel="Envoyer l'invitation"
      secondEmail
      summary={summary}
    />
  );
}

export function InvitePartnerBlock({ weddingId }: { weddingId: string }) {
  return (
    <InviteBlock
      weddingId={weddingId}
      role="couple"
      title="L'autre partenaire"
      intro="Même mariage, même espace. L'invitation est liée à cette adresse."
      emailLabel="E-mail"
      submitLabel="Envoyer l'invitation"
      quiet
    />
  );
}

export function InvitePeerBlock({ weddingId }: { weddingId: string }) {
  return (
    <InviteBlock
      weddingId={weddingId}
      role="vendor"
      title="Un confrère"
      intro="Pour un autre métier déjà en contact avec vous. Le couple peut aussi l'ajouter de son côté."
      emailLabel="E-mail du confrère"
      submitLabel="Inviter un confrère"
      quiet
    />
  );
}
