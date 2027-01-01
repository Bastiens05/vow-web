import type { Metadata } from "next";
import { CoupleDocumentsPanel } from "@/components/wedding/couple-documents-panel";
import { DocumentManager } from "@/components/wedding/document-manager";
import { DocumentRequests } from "@/components/wedding/document-requests-panel";
import { VaultPicker } from "@/components/wedding/vault-picker";
import { isVendorVaultCategory } from "@/lib/domain/vendor-vault";
import { AddVendorInvite } from "@/components/wedding/invite-block";
import { PracticalBoard } from "@/components/wedding/practical-board";
import { VendorDossier } from "@/components/wedding/vendor-dossier";
import { coupleFullNames } from "@/lib/domain/format";
import { HashScroll } from "@/components/ui/hash-scroll";
import { Card } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";
import { getPracticalSheet, getWeddingSpace, listDocuments } from "@/server/data";
import { coupleHealthConsent } from "@/server/health-consent";

export const metadata: Metadata = { title: "Documents" };

export default async function DocumentsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const space = await getWeddingSpace(id);
  const couple = space.role === "couple" || space.actingAsCouple;
  const supabase = await createClient();
  if (couple) {
    const [{ data }, { data: quotes }] = await Promise.all([
      supabase.rpc("wedding_directory", { p_wedding_id: id }),
      supabase.from("quote_intakes").select("id, email, business_name, file_name, storage_path, status").eq("wedding_id", id).eq("status", "sent"),
    ]);
    const vendors = (data ?? []).filter((person) => person.member_role === "vendor");
    const photo = vendors.some((person) => person.category === "photographer" || person.category === "videographer" || person.category === "planner");
    const guests = vendors.some((person) => person.category === "caterer" || person.category === "venue" || person.category === "planner");
    return (
      <div className="mx-auto grid w-full min-w-0 max-w-3xl grid-cols-1 gap-4 overflow-x-hidden">
        <HashScroll />
        <header className="relative z-10 min-w-0 bg-ivory pb-1">
          <h2 className="text-3xl font-semibold tracking-tight text-balance">Documents</h2>
          <FullNames wedding={space.wedding} />
          <p className="mt-2 max-w-prose text-sm leading-6 text-pretty text-muted">Un espace par prestataire.</p>
        </header>
        <CoupleDocumentsPanel weddingId={id} />
        <Card>
          {vendors.length === 0 ? <p className="text-sm text-muted">Aucun prestataire pour l&apos;instant.</p> : null}
          <AddVendorInvite weddingId={id} />
        </Card>
        {(quotes ?? []).length > 0 ? (
          <Card>
            <h3 className="text-lg font-semibold">Devis déposés</h3>
            <ul className="mt-3 grid gap-2 text-sm">
              {(quotes ?? []).map((quote) => (
                <li key={quote.id}>{quote.business_name || quote.file_name} · {quote.email}</li>
              ))}
            </ul>
          </Card>
        ) : null}
        {vendors.map((person) => (
          <VendorDossier
            key={person.user_id}
            weddingId={id}
            vendorId={person.user_id}
            couple
            businessName={person.business_name}
            fullName={person.full_name}
            category={person.category}
            phone={person.phone}
            email={person.email}
            fallbackCategory={null}
          />
        ))}
        {!photo ? <OrphanSheet weddingId={id} kind="photos" /> : null}
        {!guests ? <OrphanSheet weddingId={id} kind="guests" /> : null}
      </div>
    );
  }
  const [documents, requestsResult, vaultResult] = await Promise.all([
    listDocuments(id),
    supabase.from("signature_requests").select("*").eq("wedding_id", id),
    space.session.vendor
      ? supabase
          .from("vendor_vault_files")
          .select("id, title, category, expires_on, alert_days")
          .eq("vendor_id", space.session.vendor.id)
          .order("title")
      : Promise.resolve({ data: [] }),
  ]);
  const requests = requestsResult.data;
  const vaultFiles = vaultResult.data;
  const fileIds = (vaultFiles ?? []).map((file) => file.id);
  const { data: vaultShares } = fileIds.length
    ? await supabase.from("vendor_vault_shares").select("file_id").eq("wedding_id", id).in("file_id", fileIds)
    : { data: [] };
  const sharedIds = new Set((vaultShares ?? []).map((row) => row.file_id));
  const today = new Date().toISOString().slice(0, 10);
  const names = Object.fromEntries(space.members.map((member) => [member.userId, member.fullName]));
  return (
    <div className="mx-auto grid w-full min-w-0 max-w-3xl gap-4">
      <header className="relative z-10 min-w-0 bg-ivory pb-1">
        <h2 className="text-3xl font-semibold tracking-tight text-balance">Documents</h2>
        <FullNames wedding={space.wedding} />
        <p className="mt-2 max-w-prose break-words text-sm leading-6 text-pretty text-muted">
          Visibles uniquement par les membres de ce mariage. Une signature demandée ici est une signature électronique simple (eIDAS SES).
        </p>
      </header>
      {space.session.vendor && space.session.vendor.user_id === space.session.userId ? (
        <Card>
        <VaultPicker
          weddingId={id}
          today={today}
          files={(vaultFiles ?? []).flatMap((file) =>
            isVendorVaultCategory(file.category)
              ? [
                  {
                    id: file.id,
                    title: file.title,
                    category: file.category,
                    expiresOn: file.expires_on,
                    alertDays: file.alert_days,
                    shared: sharedIds.has(file.id),
                  },
                ]
              : [],
          )}
          vendors={space.members
            .filter((member) => member.role === "vendor" && member.userId !== space.session.userId)
            .map((member) => ({ userId: member.userId, label: member.fullName }))}
        />
        </Card>
      ) : null}
      {space.session.vendor ? (
        <Card>
          <DocumentRequests
            weddingId={id}
            vendorUserId={space.session.userId}
            vendorName={space.session.vendor.business_name || "Documents demandés"}
            couple={false}
          />
        </Card>
      ) : null}
      <Card>
        <h3 className="text-lg font-semibold tracking-tight">Documents du mariage</h3>
        <div className="mt-4">
          <DocumentManager
            weddingId={id}
            userId={space.session.userId}
            documents={documents}
            names={names}
            requests={requests ?? []}
            canRequest={space.host}
            canSign={space.actingAsCouple}
          />
        </div>
      </Card>
    </div>
  );
}

function FullNames({ wedding }: { wedding: { partner_one_name: string; partner_one_last_name: string | null; partner_two_name: string; partner_two_last_name: string | null } }) {
  const full = coupleFullNames(wedding.partner_one_name, wedding.partner_one_last_name, wedding.partner_two_name, wedding.partner_two_last_name);
  if (!full) return null;
  return <p className="mt-1 break-words text-sm text-muted">{full}</p>;
}

async function OrphanSheet({ weddingId, kind }: { weddingId: string; kind: "photos" | "guests" }) {
  const sheet = await getPracticalSheet(weddingId, { photos: kind === "photos", guests: kind === "guests" });
  const healthConsent = kind === "guests" ? await coupleHealthConsent(weddingId) : false;
  return (
    <Card>
      <PracticalBoard
        weddingId={weddingId}
        practical={null}
        groups={sheet.groups}
        guests={sheet.guests}
        canEditDetails={false}
        showDetails={false}
        showPhotos={kind === "photos"}
        showGuests={kind === "guests"}
        canEditPhotos={kind === "photos"}
        canEditGuests={kind === "guests"}
        healthConsent={healthConsent}
      />
    </Card>
  );
}
