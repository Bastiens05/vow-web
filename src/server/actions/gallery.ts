"use server";

import { revalidatePath } from "next/cache";
import { extraSelectionCents, parisStamp } from "@/lib/domain/gallery-state";
import { loadGalleryState, recordGalleryProof, saveCoupleGalleryState, saveVendorGalleryState } from "@/server/gallery-state";
import { getWeddingSpace } from "@/server/data";
import { requireSession } from "@/server/session";

function refresh(weddingId: string) {
  revalidatePath(`/mariage/${weddingId}/galerie`);
  revalidatePath(`/mariage/${weddingId}/selection`);
  revalidatePath(`/mariage/${weddingId}/album`);
  revalidatePath(`/mariage/${weddingId}/livraison`);
  revalidatePath("/livraisons");
  revalidatePath("/reglages");
}

export async function setVendorShareConsent(weddingId: string, consent: boolean) {
  const space = await getWeddingSpace(weddingId);
  if (!space.actingAsCouple) return { error: "Réservé aux mariés." };
  const state = await loadGalleryState(weddingId);
  state.vendorShareConsent = consent;
  state.vendorShareConsentAt = consent ? new Date().toISOString() : null;
  await saveCoupleGalleryState(weddingId, state);
  await recordGalleryProof({
    weddingId,
    kind: "vendor_share",
    actorId: space.session.userId,
    actorName: space.session.profile.full_name || "Mariés",
    payload: { consent, at: parisStamp() },
  });
  refresh(weddingId);
  return { success: consent ? "Accord enregistré." : "Accord retiré. Les envois sont de nouveau bloqués." };
}

export async function markDeliverySeen(weddingId: string) {
  const space = await getWeddingSpace(weddingId);
  if (!space.actingAsCouple) return;
  const state = await loadGalleryState(weddingId);
  state.deliverySeen = true;
  await saveCoupleGalleryState(weddingId, state);
  refresh(weddingId);
}

export async function toggleGalleryLock(weddingId: string, input: { fileId?: string | null; moment?: string | null; locked: boolean }) {
  const space = await getWeddingSpace(weddingId);
  const photographer = !space.actingAsCouple && space.session.vendor?.category === "photographer";
  if (!space.actingAsCouple && !photographer) return { error: "403" };
  const state = await loadGalleryState(weddingId);
  const role = space.actingAsCouple ? "couple" : "photographer";
  state.locks = state.locks.filter((lock) => !(lock.fileId === (input.fileId ?? null) && lock.moment === (input.moment ?? null) && lock.lockedByRole === role));
  if (input.locked) {
    state.locks.push({
      fileId: input.fileId ?? null,
      moment: input.moment ?? null,
      lockedByRole: role,
      photographerName: space.session.vendor?.business_name || space.session.profile.full_name || "le photographe",
    });
  }
  if (space.actingAsCouple) await saveCoupleGalleryState(weddingId, state);
  else if (space.session.vendor) await saveVendorGalleryState(weddingId, space.session.vendor.id, state);
  refresh(weddingId);
  return { success: "Verrouillage mis à jour." };
}

export async function setGuestMoments(weddingId: string, moments: Record<string, boolean>, downloadHd: boolean) {
  const space = await getWeddingSpace(weddingId);
  if (!space.actingAsCouple && space.session.vendor?.category !== "photographer") return { error: "403" };
  const state = await loadGalleryState(weddingId);
  state.guestMoments = { ...state.guestMoments, ...moments };
  state.guestDownloadHd = downloadHd;
  if (space.actingAsCouple) await saveCoupleGalleryState(weddingId, state);
  else if (space.session.vendor?.category === "photographer") {
    await saveVendorGalleryState(weddingId, space.session.vendor.id, state);
    await saveCoupleGalleryState(weddingId, state).catch(() => undefined);
  }
  refresh(weddingId);
  return { success: "Partage invités mis à jour." };
}

export async function toggleSelectionPhoto(weddingId: string, productKey: string, fileId: string) {
  const space = await getWeddingSpace(weddingId);
  if (!space.actingAsCouple) return { error: "Réservé aux mariés." };
  const state = await loadGalleryState(weddingId);
  const selection = state.selections.find((item) => item.key === productKey) ?? state.selections[0];
  if (!selection) return { error: "Sélection introuvable." };
  if (selection.validatedAt) return { error: "La sélection est validée. Demandez une modification." };
  selection.fileIds = selection.fileIds.includes(fileId) ? selection.fileIds.filter((id) => id !== fileId) : [...selection.fileIds, fileId];
  await saveCoupleGalleryState(weddingId, state);
  refresh(weddingId);
  return { success: "Sélection mise à jour." };
}

export async function commentSelectionPhoto(weddingId: string, productKey: string, fileId: string, comment: string) {
  const space = await getWeddingSpace(weddingId);
  if (!space.actingAsCouple) return { error: "Réservé aux mariés." };
  const state = await loadGalleryState(weddingId);
  const selection = state.selections.find((item) => item.key === productKey);
  if (!selection || selection.validatedAt) return { error: "Sélection verrouillée." };
  selection.comments[fileId] = comment.slice(0, 280);
  await saveCoupleGalleryState(weddingId, state);
  refresh(weddingId);
  return { success: "Commentaire enregistré." };
}

export async function validateSelection(weddingId: string, productKey: string) {
  const space = await getWeddingSpace(weddingId);
  if (!space.actingAsCouple) return { error: "Réservé aux mariés." };
  const state = await loadGalleryState(weddingId);
  const selection = state.selections.find((item) => item.key === productKey);
  if (!selection) return { error: "Sélection introuvable." };
  const stamp = new Date().toISOString();
  selection.validatedAt = stamp;
  selection.validatedBy = space.session.profile.full_name || "Mariés";
  await saveCoupleGalleryState(weddingId, state);
  await recordGalleryProof({
    weddingId,
    kind: "selection",
    productKey,
    actorId: space.session.userId,
    actorName: selection.validatedBy,
    payload: {
      count: selection.fileIds.length,
      extraCents: extraSelectionCents(selection),
      at: parisStamp(),
    },
  });
  refresh(weddingId);
  return { success: `Sélection validée le ${parisStamp()}.` };
}

export async function approveAlbumPrint(weddingId: string) {
  const space = await getWeddingSpace(weddingId);
  if (!space.actingAsCouple) return { error: "Réservé aux mariés." };
  const session = await requireSession();
  await recordGalleryProof({
    weddingId,
    kind: "bat",
    actorId: session.userId,
    actorName: session.profile.full_name || "Mariés",
    payload: { at: parisStamp() },
  });
  const state = await loadGalleryState(weddingId);
  state.batApprovedAt = new Date().toISOString();
  state.batApprovedBy = session.profile.full_name || "Mariés";
  await saveCoupleGalleryState(weddingId, state);
  refresh(weddingId);
  return { success: `Bon pour impression enregistré le ${parisStamp()}.` };
}

export async function reopenSelection(weddingId: string, productKey: string) {
  const space = await getWeddingSpace(weddingId);
  if (space.actingAsCouple || space.session.vendor?.category !== "photographer") return { error: "Réservé au photographe." };
  const state = await loadGalleryState(weddingId);
  const selection = state.selections.find((item) => item.key === productKey);
  if (selection) {
    selection.validatedAt = null;
    selection.validatedBy = null;
  }
  state.batApprovedAt = null;
  state.batApprovedBy = null;
  await saveVendorGalleryState(weddingId, space.session.vendor.id, state);
  await saveCoupleGalleryState(weddingId, state);
  refresh(weddingId);
  return { success: "Sélection rouverte. Une nouvelle validation sera nécessaire." };
}

export async function sendPhotosToVendors(weddingId: string) {
  const space = await getWeddingSpace(weddingId);
  if (space.actingAsCouple || space.session.vendor?.category !== "photographer") return { error: "Seul le photographe peut envoyer." };
  const state = await loadGalleryState(weddingId);
  if (!state.vendorShareConsent) return { error: "En attente de l'accord des mariés." };
  refresh(weddingId);
  return { success: "Sélection prête. Aucun e-mail réel n'a été envoyé." };
}
