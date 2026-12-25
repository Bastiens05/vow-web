"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { SavedMark } from "@/components/ui/autosave";
import { AddressInput } from "@/components/ui/address-input";
import { Field, TextArea, TextInput } from "@/components/ui/field";
import { SwipeRow } from "@/components/ui/swipe-row";
import { UndoToast, useUndoable } from "@/components/ui/undo-toast";
import { addGuest, addPhotoGroup, deleteGuest, deletePhotoGroup, saveMusic, savePractical } from "@/server/actions/sheets";
import { rsvpLabel, type RsvpMark } from "@/lib/domain/rsvp";
import type { GuestRow, PhotoGroupRow, PracticalRow } from "@/server/data";

export type GuestWithRsvp = GuestRow & { rsvp?: RsvpMark };

export function PracticalBoard({
  weddingId,
  practical,
  groups,
  guests,
  canEditDetails,
  showPhotos,
  showGuests,
  showMusic = false,
  musicNotes = "",
  canEditPhotos,
  canEditGuests,
  canEditMusic = false,
  showDetails = true,
  showHeadings = true,
  photosId = "photos",
  guestsId = "guests",
}: {
  weddingId: string;
  practical: PracticalRow | null;
  groups: PhotoGroupRow[];
  guests: GuestWithRsvp[];
  canEditDetails: boolean;
  showPhotos: boolean;
  showGuests: boolean;
  showMusic?: boolean;
  musicNotes?: string;
  canEditPhotos: boolean;
  canEditGuests: boolean;
  canEditMusic?: boolean;
  showDetails?: boolean;
  showHeadings?: boolean;
  photosId?: string;
  guestsId?: string;
}) {
  return (
    <div className="space-y-8">
      {showMusic ? <Music weddingId={weddingId} notes={musicNotes} canEdit={canEditMusic} showHeading={showHeadings} /> : null}
      {showDetails ? <DetailsForm weddingId={weddingId} practical={practical} canEdit={canEditDetails} /> : null}
      {showPhotos ? <Groups id={photosId} weddingId={weddingId} groups={groups} canEdit={canEditPhotos} showHeading={showHeadings} /> : null}
      {showGuests ? <Guests id={guestsId} weddingId={weddingId} guests={guests} canEdit={canEditGuests} showHeading={showHeadings} /> : null}
    </div>
  );
}

function Music({ weddingId, notes, canEdit, showHeading }: { weddingId: string; notes: string; canEdit: boolean; showHeading: boolean }) {
  const action = saveMusic.bind(null, weddingId);
  const [state, formAction, pending] = useActionState(action, {});
  const field = (
    <Field label="Musique" hint="Pour le DJ. Les autres métiers ne voient pas cette note.">
      <TextArea name="music_notes" defaultValue={notes} disabled={!canEdit} />
    </Field>
  );
  return (
    <section>
      {showHeading ? <h3 className="text-lg font-semibold tracking-tight">Musique</h3> : null}
      {canEdit ? (
        <form action={formAction} className="mt-3 space-y-3">
          {field}
          {state.error ? <Alert>{state.error}</Alert> : null}
          {state.success ? <Alert tone="success">{state.success}</Alert> : null}
          <Button type="submit" disabled={pending}>{pending ? "Enregistrement…" : "Enregistrer la musique"}</Button>
        </form>
      ) : (
        <div className="mt-3">{field}</div>
      )}
    </section>
  );
}

function DetailsForm({
  weddingId,
  practical,
  canEdit,
}: {
  weddingId: string;
  practical: PracticalRow | null;
  canEdit: boolean;
}) {
  const action = savePractical.bind(null, weddingId);
  const [state, formAction, pending] = useActionState(action, {});
  const [step, setStep] = useState(0);
  const steps = ["Téléphones", "Adresses", "Contacts", "Notes"];
  const fields = (
    <div className="grid gap-4">
      {canEdit ? <p className="text-sm text-muted">Étape {step + 1} sur {steps.length} · {steps[step]}</p> : null}
      <div className={step === 0 || !canEdit ? "grid gap-4 sm:grid-cols-2" : "hidden"}>
        <Field label="Téléphone, premier partenaire">
          <TextInput name="partner_one_phone" defaultValue={practical?.partner_one_phone ?? ""} disabled={!canEdit} />
        </Field>
        <Field label="Téléphone, second partenaire">
          <TextInput name="partner_two_phone" defaultValue={practical?.partner_two_phone ?? ""} disabled={!canEdit} />
        </Field>
      </div>
      <div className={step === 1 || !canEdit ? "grid gap-4" : "hidden"}>
        <Field label="Adresse postale">
          <AddressInput name="postal_address" defaultValue={practical?.postal_address ?? ""} disabled={!canEdit} weddingId={weddingId} />
        </Field>
        <Field label="Adresse de la cérémonie">
          <AddressInput name="ceremony_address" defaultValue={practical?.ceremony_address ?? ""} disabled={!canEdit} weddingId={weddingId} />
        </Field>
        <Field label="Adresse de la réception">
          <AddressInput name="reception_address" defaultValue={practical?.reception_address ?? ""} disabled={!canEdit} weddingId={weddingId} />
        </Field>
      </div>
      <div className={step === 2 || !canEdit ? "" : "hidden"}>
        <Field label="Contacts utiles" hint="Témoins, parents, régisseur. Un par ligne.">
          <TextArea name="key_contacts" defaultValue={practical?.key_contacts ?? ""} disabled={!canEdit} />
        </Field>
      </div>
      <div className={step === 3 || !canEdit ? "" : "hidden"}>
        <Field label="Notes">
          <TextArea name="notes" defaultValue={practical?.notes ?? ""} disabled={!canEdit} className="min-h-20" />
        </Field>
      </div>
    </div>
  );
  if (!canEdit) return <section>{fields}</section>;
  return (
    <form action={formAction} className="space-y-4">
      {fields}
      {state.error ? <Alert>{state.error}</Alert> : null}
      {state.success ? <Alert tone="success">{state.success}</Alert> : null}
      <div className="flex flex-wrap gap-2">
        {step > 0 ? (
          <Button type="button" variant="secondary" onClick={() => setStep((value) => value - 1)}>
            Étape précédente
          </Button>
        ) : null}
        {step < 3 ? (
          <Button type="button" onClick={() => setStep((value) => value + 1)}>
            Continuer
          </Button>
        ) : (
          <Button type="submit" disabled={pending} aria-busy={pending}>
            {pending ? "Enregistrement…" : "Enregistrer les infos"}
          </Button>
        )}
      </div>
    </form>
  );
}

function Groups({
  id,
  weddingId,
  groups,
  canEdit,
  showHeading,
}: {
  id: string;
  weddingId: string;
  groups: PhotoGroupRow[];
  canEdit: boolean;
  showHeading: boolean;
}) {
  const action = addPhotoGroup.bind(null, weddingId);
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <section id={id} className="scroll-mt-24">
      {showHeading ? (
        <>
          <h2 className="text-lg font-semibold tracking-tight">Photos de groupe</h2>
          <p className="mt-1 mb-4 text-sm text-muted">L’ordre de passage, les personnes, une note pour le photographe.</p>
        </>
      ) : null}
      <ol className="space-y-2">
        {groups.map((group, index) => (
          <li key={group.id} className="flex items-start justify-between gap-3 rounded-2xl bg-ivory px-4 py-3">
            <div>
              <p className="text-xs text-muted">{index + 1}</p>
              <p className="font-medium">{group.title}</p>
              {group.people ? <p className="mt-1 text-sm text-muted">{group.people}</p> : null}
              {group.notes ? <p className="mt-1 text-sm">{group.notes}</p> : null}
            </div>
            {canEdit ? (
              <form action={deletePhotoGroup}>
                <input type="hidden" name="id" value={group.id} />
                <input type="hidden" name="wedding_id" value={weddingId} />
                <Button type="submit" variant="ghost">
                  Supprimer
                </Button>
              </form>
            ) : null}
          </li>
        ))}
      </ol>
      {canEdit ? <form action={formAction} className="mt-4 grid gap-3 sm:grid-cols-2">
        <Field label="Groupe">
          <TextInput name="title" required placeholder="Famille de la mariée" />
        </Field>
        <Field label="Personnes">
          <TextInput name="people" placeholder="Parents, frère, oncles" />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Note">
            <TextInput name="notes" placeholder="Juste après la cérémonie" />
          </Field>
        </div>
        {state.error ? <Alert>{state.error}</Alert> : null}
        <Button type="submit" variant="secondary" disabled={pending}>
          {pending ? "Ajout…" : "Ajouter le groupe"}
        </Button>
      </form> : null}
    </section>
  );
}

function tableCaption(label: string | null | undefined): string {
  const value = (label ?? "").trim();
  if (!value) return "Table —";
  if (/^tables?\b/i.test(value)) return value;
  return `Table ${value}`;
}

function GuestCard({ guest }: { guest: GuestWithRsvp }) {
  return (
    <div className="px-3 py-3 text-sm">
      <p className="break-words font-medium">{guest.full_name}</p>
      {guest.rsvp ? <p className="mt-1 text-sm">{rsvpLabel(guest.rsvp)}</p> : null}
      <p className="mt-1 break-words text-muted">{tableCaption(guest.table_label)} · {guest.dietary || "Régime non précisé"}</p>
      {guest.notes ? <p className="mt-1 break-words text-xs text-muted">{guest.notes}</p> : null}
    </div>
  );
}

function Guests({
  id,
  weddingId,
  guests,
  canEdit,
  showHeading,
}: {
  id: string;
  weddingId: string;
  guests: GuestWithRsvp[];
  canEdit: boolean;
  showHeading: boolean;
}) {
  const router = useRouter();
  const action = addGuest.bind(null, weddingId);
  const [state, formAction, pending] = useActionState(action, {});
  const removed = useUndoable<GuestRow>((guest) => {
    const form = new FormData();
    form.set("id", guest.id);
    form.set("wedding_id", weddingId);
    void deleteGuest(form).then(() => router.refresh());
  });
  const shown = guests.filter((guest) => guest.id !== removed.item?.id);
  return (
    <section id={id} className="scroll-mt-24">
      {showHeading ? (
        <>
          <h2 className="text-lg font-semibold tracking-tight">Invités</h2>
          <p className="mt-1 mb-4 text-sm text-muted">Table et régime, pour le traiteur et le plan de salle.</p>
        </>
      ) : null}
      <ul className="grid gap-2 md:hidden">
        {shown.map((guest) => (
          <li key={guest.id}>
            {canEdit ? (
              <SwipeRow label={guest.full_name} onDelete={() => removed.arm(guest)}>
                <GuestCard guest={guest} />
              </SwipeRow>
            ) : (
              <div className="rounded-2xl border border-line bg-paper px-3 py-3 text-sm">
                <GuestCard guest={guest} />
              </div>
            )}
          </li>
        ))}
      </ul>
      {removed.item ? <UndoToast message="Invité supprimé" onUndo={removed.cancel} /> : null}
      <div className="hidden overflow-x-auto rounded-2xl border border-line md:block">
        <table className="w-full min-w-0 text-left text-sm">
          <thead className="text-xs text-muted">
            <tr>
              <th className="px-3 py-2 font-medium">Nom</th>
              <th className="px-3 py-2 font-medium">Table</th>
              <th className="px-3 py-2 font-medium">Régime</th>
              <th className="px-3 py-2 font-medium">Réponse</th>
              <th className="px-3 py-2 font-medium" />
            </tr>
          </thead>
          <tbody>
            {guests.map((guest) => (
              <tr key={guest.id} className="border-t border-line">
                <td className="px-3 py-2">
                  <p className="font-medium">{guest.full_name}</p>
                  {guest.notes ? <p className="text-xs text-muted">{guest.notes}</p> : null}
                </td>
                <td className="px-3 py-2">{tableCaption(guest.table_label)}</td>
                <td className="px-3 py-2">{guest.dietary}</td>
                <td className="px-3 py-2">{guest.rsvp ? rsvpLabel(guest.rsvp) : "En attente"}</td>
                <td className="px-3 py-2 text-right">
                  {canEdit ? (
                    <form action={deleteGuest}>
                      <input type="hidden" name="id" value={guest.id} />
                      <input type="hidden" name="wedding_id" value={weddingId} />
                      <button type="submit" className="min-h-11 rounded-full px-3 text-xs text-muted">
                        Supprimer
                      </button>
                    </form>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {canEdit ? (
      <form
        action={formAction}
        className="mt-4 grid gap-3 sm:grid-cols-2"
      >
        <Field label="Nom">
          <TextInput name="full_name" required />
        </Field>
        <Field label="Table">
          <TextInput name="table_label" placeholder="Table 3" />
        </Field>
        <Field label="Régime">
          <TextInput name="dietary" placeholder="Végétarien" />
        </Field>
        <Field label="Note">
          <TextInput name="notes" />
        </Field>
        {state.error ? (
          <div className="sm:col-span-2">
            <Alert>{state.error}</Alert>
          </div>
        ) : null}
        <div className="sm:col-span-2">
          <Button type="submit" disabled={pending}>
            {pending ? "Ajout…" : "Ajouter"}
          </Button>
          <SavedMark text={pending ? "Ajout…" : state.success ? "Enregistré" : ""} />
        </div>
      </form>
      ) : null}
    </section>
  );
}
