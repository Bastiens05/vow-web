import type { Metadata } from "next";
import Link from "next/link";
import { ContactFormLink } from "@/components/account/contact-form-link";
import { ManualLeadForm } from "@/components/account/manual-lead-form";
import { Badge } from "@/components/ui/badge";
import { Button, ButtonLink, buttonClass } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SelectInput } from "@/components/ui/field";
import { PageHeader } from "@/components/ui/page-header";
import { leadPipelineLabel, leadPipelineStatus, LEAD_PIPELINE_STORED_STATUSES } from "@/lib/domain/pipeline";
import { vendorSpaceTitle } from "@/lib/domain/vendor-space";
import { formatLongDate } from "@/lib/domain/format";
import { requestSiteUrl } from "@/lib/site-origin";
import { createClient } from "@/lib/supabase/server";
import { createWeddingFromLead, setLeadStatus } from "@/server/actions/leads";
import { draftLeadReply } from "@/server/actions/lead-draft";
import { requireSession } from "@/server/session";
import { notFound } from "next/navigation";

export const metadata: Metadata = { title: "Demandes de contact" };

const STEPS = [
  { title: "Le lien", text: "Vous le copiez dans une bio ou sur votre site." },
  { title: "Le formulaire", text: "Le couple le remplit, sans créer de compte." },
  { title: "La demande", text: "Elle arrive ici, à transformer en mariage." },
];

export default async function LeadsPage() {
  const session = await requireSession();
  if (session.profile.role !== "vendor" || !session.vendor) notFound();
  const supabase = await createClient();
  const { data: leads } = await supabase
    .from("leads")
    .select("*")
    .eq("vendor_id", session.vendor.id)
    .order("created_at", { ascending: false });
  const rows = leads ?? [];
  const weddingIds = rows.flatMap((lead) => (lead.wedding_id ? [lead.wedding_id] : []));
  const { data: quotes } = weddingIds.length
    ? await supabase.from("quotes").select("wedding_id, status").in("wedding_id", weddingIds)
    : { data: [] };
  const formUrl = `${await requestSiteUrl()}/demande/${session.vendor.slug}`;
  const published = Boolean(session.vendor.published);
  return (
    <div className="mx-auto w-full max-w-5xl px-5 py-8 sm:py-10">
      <p className="mb-4 text-sm">
        <Link href="/marketing" className="underline">
          Retour au marketing
        </Link>
      </p>
      <PageHeader
        eyebrow={vendorSpaceTitle(session.vendor.category)}
        title="Demandes de contact"
        description="Ajoutez un prospect à la main, ou partagez le formulaire public. Suivi : nouvelle demande, en discussion, premier RDV, devis envoyé, puis gagnée ou perdue."
      />
      <Card className="mb-8">
        {published ? (
          <ContactFormLink url={formUrl} />
        ) : (
          <div className="space-y-3">
            <p className="text-sm leading-6">
              Le lien public n&apos;est pas encore actif. Publiez votre vitrine et ajoutez une présentation d&apos;au moins 40 caractères pour que les couples puissent envoyer une demande.
            </p>
            <p className="break-all rounded-2xl bg-ivory px-3 py-3 text-sm text-muted">{formUrl}</p>
            <ButtonLink href="/espace/profil">Publier la vitrine</ButtonLink>
          </div>
        )}
      </Card>
      <Card className="mb-8">
        <ManualLeadForm />
      </Card>
      {rows.length === 0 ? (
        <Card>
          <h2 className="text-lg font-semibold tracking-tight">Aucune demande pour l&apos;instant</h2>
          <ol className="mt-6 grid gap-4 sm:grid-cols-3">
            {STEPS.map((step, index) => (
              <li key={step.title} className="rounded-2xl border border-line bg-ivory/60 p-4">
                <p className="text-xs font-medium text-muted">{index + 1}</p>
                <p className="mt-2 font-medium">{step.title}</p>
                <p className="mt-1 text-sm leading-6 text-muted">{step.text}</p>
              </li>
            ))}
          </ol>
        </Card>
      ) : null}
      <ul className="space-y-3">
        {rows.map((lead) => {
          const pipeline = leadPipelineStatus({
            status: lead.status,
            weddingId: lead.wedding_id,
            quoteStatuses: (quotes ?? []).filter((quote) => quote.wedding_id === lead.wedding_id).map((quote) => quote.status),
          });
          return (
            <li key={lead.id}>
              <Card className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl font-semibold tracking-tight">{lead.full_names}</h2>
                  <Badge>{leadPipelineLabel(pipeline)}</Badge>
                </div>
                <p className="text-sm text-muted">
                  {lead.email}
                  {lead.phone ? ` · ${lead.phone}` : ""}
                  {lead.wedding_date ? ` · ${formatLongDate(lead.wedding_date)}` : ""}
                  {lead.place ? ` · ${lead.place}` : ""}
                  {lead.guest_count !== null ? ` · ${lead.guest_count} invités` : ""}
                </p>
                {lead.message ? <p className="text-sm leading-6">{lead.message}</p> : null}
                <form
                  action={async () => {
                    "use server";
                    await draftLeadReply(lead.id);
                  }}
                >
                  <button type="submit">Rédiger une réponse · IA</button>
                </form>
                <div className="flex flex-wrap items-center gap-2">
                  {lead.wedding_id ? (
                    <ButtonLink href={`/mariage/${lead.wedding_id}`} variant="secondary">
                      Ouvrir le mariage
                    </ButtonLink>
                  ) : (
                    <form action={createWeddingFromLead}>
                      <input type="hidden" name="id" value={lead.id} />
                      <Button type="submit">Créer le mariage</Button>
                    </form>
                  )}
                  <a className={buttonClass("secondary")} href={`mailto:${lead.email}?subject=${encodeURIComponent("Votre demande de contact")}`}>
                    Répondre
                  </a>
                  <form action={setLeadStatus} className="flex items-center gap-2">
                    <input type="hidden" name="id" value={lead.id} />
                    <SelectInput
                      name="status"
                      defaultValue={pipeline === "devis_envoye" || pipeline === "premier_rdv" ? "en_discussion" : pipeline}
                      aria-label="Statut"
                    >
                      {LEAD_PIPELINE_STORED_STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {leadPipelineLabel(status)}
                        </option>
                      ))}
                    </SelectInput>
                    <Button type="submit" variant="ghost">
                      Mettre à jour
                    </Button>
                  </form>
                </div>
              </Card>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
