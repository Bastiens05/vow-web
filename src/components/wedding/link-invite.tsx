"use client";

import { useState } from "react";
import { useActionState } from "react";
import { RealtimeRefresh } from "@/components/live/realtime-refresh";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, SelectInput, TextInput } from "@/components/ui/field";
import { OFFERED_CATEGORIES, categoryLabel, isVendorCategory } from "@/lib/domain/categories";
import { invitationPath } from "@/lib/domain/paths";
import { createInvitation, resendInvitation, revokeInvitation } from "@/server/actions/weddings";

export type InviteCard = {
  id: string;
  invited_role: "vendor" | "couple";
  invitee_name: string;
  invitee_trade: string;
  token: string;
  email: string;
  concealContact: boolean;
  createdAt?: string;
};

export function LinkInvite({
  origin,
  weddingId,
  role,
  invitations,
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
  origin: string;
  weddingId: string;
  role: "vendor" | "couple";
  invitations: InviteCard[];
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
  const [state, action, pending] = useActionState(createInvitation, {});
  const [sentEmail, setSentEmail] = useState("");
  const waiting = invitations.filter((invitation) => invitation.invited_role === role);
  const created = state.success?.match(/https?:\/\/\S+/)?.[0] ?? null;
  return (
    <section className={quiet ? "mt-8 border-t border-line pt-6" : "mt-6 rounded-3xl border border-line bg-paper p-5"}>
      <RealtimeRefresh
        channel={`invite-${weddingId}-${role}${quiet ? "-quiet" : ""}`}
        subscriptions={[
          { table: "invitations", event: "*", filter: `wedding_id=eq.${weddingId}` },
          { table: "wedding_members", event: "INSERT", filter: `wedding_id=eq.${weddingId}` },
        ]}
      />
      <h3 className={quiet ? "text-base font-medium" : "text-lg font-semibold tracking-tight"}>{title}</h3>
      <p className="mt-1 text-sm leading-6 text-muted">{intro}</p>
      {summary ? (
        <dl className="mt-4 grid gap-1 text-sm">
          <div>
            <dt className="text-muted">Mariage</dt>
            <dd className="font-medium">{summary.title}</dd>
          </div>
          <div>
            <dt className="text-muted">Date</dt>
            <dd>{summary.date}</dd>
          </div>
          <div>
            <dt className="text-muted">Lieu</dt>
            <dd>{summary.venue || "À préciser"}</dd>
          </div>
        </dl>
      ) : null}
      <form
        action={async (formData) => {
          setSentEmail(String(formData.get("email") ?? ""));
          await action(formData);
        }}
        className="mt-4 grid gap-3"
      >
        <input type="hidden" name="wedding_id" value={weddingId} />
        <input type="hidden" name="role" value={role} />
        <Field label={emailLabel}>
          <TextInput name="email" type="email" required={!secondEmail} placeholder="prenom@exemple.fr" />
        </Field>
        {secondEmail ? (
          <Field label="Second e-mail" hint="Facultatif, pour l'autre partenaire.">
            <TextInput name="email_two" type="email" placeholder="prenom@exemple.fr" />
          </Field>
        ) : null}
        {withName ? (
          <Field label="Nom" hint="Facultatif.">
            <TextInput name="invitee_name" placeholder="Atelier Lumière" />
          </Field>
        ) : null}
        {withTrade ? (
          <Field label="Métier" hint="Facultatif.">
            <SelectInput name="invitee_trade" defaultValue="">
              <option value="">À préciser</option>
              {OFFERED_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {categoryLabel(category)}
                </option>
              ))}
            </SelectInput>
          </Field>
        ) : null}
        {state.error ? <Alert>{state.error}</Alert> : null}
        {state.success ? <Alert tone="success">{state.success.replace(/https?:\/\/\S+/, "").trim()}</Alert> : null}
        {created ? <code className="block overflow-x-auto rounded-lg bg-ivory px-3 py-2 text-xs">{created}</code> : null}
        {state.success && sentEmail ? <p className="text-sm text-ink">{sentEmail}</p> : null}
        <Button type="submit" variant={quiet ? "secondary" : "primary"} disabled={pending} className="w-fit">
          {pending ? "Envoi…" : submitLabel}
        </Button>
      </form>
      <ul className="mt-5 space-y-3">
        {waiting.length === 0 ? <li className="text-sm text-muted">Aucune invitation en attente.</li> : null}
        {waiting.map((invitation) => (
          <PendingInvite key={invitation.id} weddingId={weddingId} invitation={invitation} origin={origin} />
        ))}
      </ul>
    </section>
  );
}

function PendingInvite({ weddingId, invitation, origin }: { weddingId: string; invitation: InviteCard; origin: string }) {
  const [copied, setCopied] = useState(false);
  const link = `${origin}${invitationPath(invitation.token)}`;
  const trade = invitation.invitee_trade && isVendorCategory(invitation.invitee_trade) ? categoryLabel(invitation.invitee_trade) : "";
  const title = invitation.concealContact ? invitation.invitee_name || "Prestataire" : invitation.invitee_name || invitation.email;
  return (
    <li className="rounded-2xl border border-line bg-ivory/60 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <p className="font-medium">{title}</p>
        <Badge>En attente</Badge>
        {trade ? <Badge>{trade}</Badge> : null}
      </div>
      {!invitation.concealContact && invitation.email ? <p className="mt-1 text-sm text-muted">{invitation.email}</p> : null}
      {invitation.createdAt ? <p className="mt-1 text-sm text-muted">Envoyée le {new Date(invitation.createdAt).toLocaleDateString("fr-FR")}</p> : null}
      <p className="mt-1 text-sm">Statut : en attente</p>
      {invitation.token ? <code className="mt-3 block overflow-x-auto rounded-lg bg-paper px-3 py-2 text-xs">{link}</code> : <p className="mt-3 text-sm text-muted">Lien indisponible pour le moment.</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        {invitation.token ? (
        <button
          type="button"
          className="rounded-full border border-line bg-paper px-3 py-2 text-sm"
          onClick={async () => {
            await navigator.clipboard.writeText(link);
            setCopied(true);
          }}
        >
          {copied ? "Copié" : "Copier le lien"}
        </button>
        ) : null}
        {!invitation.concealContact ? (
          <a
            className="rounded-full border border-line bg-paper px-3 py-2 text-sm"
            href={`mailto:${invitation.email}?subject=${encodeURIComponent("Votre espace Ringlink")}&body=${encodeURIComponent(`Bonjour,\n\nVotre espace est prêt :\n${link}\n`)}`}
          >
            Écrire
          </a>
        ) : null}
        <form action={resendInvitation}>
          <input type="hidden" name="wedding_id" value={weddingId} />
          <input type="hidden" name="id" value={invitation.id} />
          <Button type="submit" variant="secondary">
            Renvoyer
          </Button>
        </form>
        <form action={revokeInvitation}>
          <input type="hidden" name="wedding_id" value={weddingId} />
          <input type="hidden" name="id" value={invitation.id} />
          <Button type="submit" variant="ghost">
            Annuler
          </Button>
        </form>
      </div>
    </li>
  );
}
