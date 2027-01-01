import {
  emptyGalleryState,
  type GalleryLock,
  type GalleryProof,
  type GallerySelection,
  type GalleryState,
} from "@/lib/domain/gallery-state";
import { cache } from "react";
import type { Json } from "@/lib/database.types";
import { createClient } from "@/lib/supabase/server";

const FALLBACK_KEY = "ringlink";
const TRACK_PREFIX = "RLGALLERY:";

function missing(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return error.code === "PGRST202" || error.code === "PGRST205" || error.code === "42P01" || /schema cache|does not exist|Could not find/i.test(error.message ?? "");
}

function asRecord(value: Json | null | undefined): Record<string, Json | undefined> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return value as Record<string, Json | undefined>;
}

function parseState(raw: unknown): GalleryState {
  const base = emptyGalleryState();
  if (!raw || typeof raw !== "object") return base;
  const data = raw as Partial<GalleryState>;
  return {
    ...base,
    ...data,
    vendorShareConsent: Boolean(data.vendorShareConsent),
    facesEnabled: Boolean(data.facesEnabled),
    guestMoments: { ...base.guestMoments, ...(data.guestMoments ?? {}) },
    locks: Array.isArray(data.locks) ? data.locks : [],
    selections: Array.isArray(data.selections) && data.selections.length > 0 ? data.selections : base.selections,
    proofs: Array.isArray(data.proofs) ? data.proofs : [],
    persisted: data.persisted ?? "fallback",
  };
}

export const loadGalleryState = cache(async (weddingId: string): Promise<GalleryState> => {
  const supabase = await createClient();
  const dedicated = await supabase.from("gallery_settings" as never).select("*").eq("wedding_id", weddingId).maybeSingle();
  if (!dedicated.error) {
    const settings = dedicated.data as Record<string, unknown> | null;
    const [{ data: locks }, { data: selections }, { data: proofs }] = await Promise.all([
      supabase.from("gallery_locks" as never).select("*").eq("wedding_id", weddingId),
      supabase.from("gallery_selections" as never).select("*").eq("wedding_id", weddingId),
      supabase.from("gallery_proofs" as never).select("*").eq("wedding_id", weddingId).order("recorded_at", { ascending: false }),
    ]);
    const state = emptyGalleryState();
    state.persisted = "tables";
    if (settings) {
      state.vendorShareConsent = Boolean(settings.vendor_share_consent);
      state.vendorShareConsentAt = (settings.vendor_share_consent_at as string | null) ?? null;
      state.facesEnabled = Boolean(settings.faces_enabled);
      state.guestMoments = { ...state.guestMoments, ...((settings.guest_moments as Record<string, boolean>) ?? {}) };
      state.guestDownloadHd = Boolean(settings.guest_download_hd);
      state.guestExpiresAt = (settings.guest_expires_at as string | null) ?? null;
    }
    state.locks = ((locks ?? []) as Array<Record<string, unknown>>).map((row) => ({
      fileId: (row.file_id as string | null) ?? null,
      moment: (row.moment as string | null) ?? null,
      lockedByRole: row.locked_by_role === "photographer" ? "photographer" : "couple",
      photographerName: String(row.photographer_name ?? ""),
    }));
    const selectionIds = ((selections ?? []) as Array<Record<string, unknown>>).map((row) => String(row.id));
    const items = selectionIds.length
      ? await supabase.from("gallery_selection_items" as never).select("selection_id, file_id, comment").in("selection_id", selectionIds)
      : { data: [] };
    const itemRows = (items.data ?? []) as Array<Record<string, unknown>>;
    state.selections = ((selections ?? []) as Array<Record<string, unknown>>).map((row) => {
      const own = itemRows.filter((item) => item.selection_id === row.id);
      const comments: Record<string, string> = {};
      own.forEach((item) => {
        comments[String(item.file_id)] = String(item.comment ?? "");
      });
      const proof = ((proofs ?? []) as Array<Record<string, unknown>>).find(
        (item) => item.kind === "selection" && item.product_key === row.product_key,
      );
      return {
        key: String(row.product_key),
        label: String(row.product_label),
        quotaMin: Number(row.quota_min ?? 0),
        quotaMax: Number(row.quota_max ?? 0),
        extraPriceCents: Number(row.extra_price_cents ?? 0),
        dueOn: (row.due_on as string | null) ?? null,
        message: String(row.message ?? ""),
        fileIds: own.map((item) => String(item.file_id)),
        comments,
        validatedAt: proof ? String(proof.recorded_at) : null,
        validatedBy: proof ? String(proof.actor_name ?? "") : null,
      };
    });
    if (state.selections.length === 0) state.selections = emptyGalleryState().selections;
    state.proofs = ((proofs ?? []) as Array<Record<string, unknown>>).map((row) => ({
      kind: row.kind as GalleryProof["kind"],
      productKey: (row.product_key as string | null) ?? null,
      actorName: String(row.actor_name ?? ""),
      recordedAt: String(row.recorded_at),
      payload: (row.payload as GalleryProof["payload"]) ?? {},
    }));
    const bat = state.proofs.find((proof) => proof.kind === "bat");
    state.batApprovedAt = bat?.recordedAt ?? null;
    state.batApprovedBy = bat?.actorName ?? null;
    return state;
  }
  if (!missing(dedicated.error) && dedicated.error) {
    // keep falling back
  }

  const [{ data: profile }, { data: tracks }] = await Promise.all([
    supabase.from("wedding_profile").select("facts").eq("wedding_id", weddingId).maybeSingle(),
    supabase.from("delivery_tracks").select("note").eq("wedding_id", weddingId),
  ]);
  const facts = asRecord(profile?.facts ?? null);
  const coupleState = parseState(facts[FALLBACK_KEY]);
  const vendorNote = (tracks ?? []).map((row) => row.note).find((note) => note.startsWith(TRACK_PREFIX));
  const vendorState = vendorNote ? parseState(JSON.parse(vendorNote.slice(TRACK_PREFIX.length))) : emptyGalleryState();
  const locks: GalleryLock[] = [...coupleState.locks.filter((lock) => lock.lockedByRole === "couple"), ...vendorState.locks.filter((lock) => lock.lockedByRole === "photographer")];
  return {
    ...coupleState,
    locks,
    selections: vendorState.selections.some((item) => item.quotaMax > 0) ? vendorState.selections.map((vendorSel) => {
      const coupleSel = coupleState.selections.find((item) => item.key === vendorSel.key);
      return coupleSel ? { ...vendorSel, fileIds: coupleSel.fileIds, comments: coupleSel.comments, validatedAt: coupleSel.validatedAt, validatedBy: coupleSel.validatedBy } : vendorSel;
    }) : coupleState.selections,
    proofs: [...coupleState.proofs, ...vendorState.proofs],
    batApprovedAt: coupleState.batApprovedAt,
    batApprovedBy: coupleState.batApprovedBy,
    deliverySeen: coupleState.deliverySeen,
    persisted: "fallback",
  };
});

export async function saveCoupleGalleryState(weddingId: string, state: GalleryState): Promise<"tables" | "fallback"> {
  const supabase = await createClient();
  const upsert = await supabase.from("gallery_settings" as never).upsert({
    wedding_id: weddingId,
    vendor_share_consent: state.vendorShareConsent,
    vendor_share_consent_at: state.vendorShareConsentAt,
    faces_enabled: state.facesEnabled,
    guest_moments: state.guestMoments,
    guest_download_hd: state.guestDownloadHd,
    guest_expires_at: state.guestExpiresAt,
    updated_at: new Date().toISOString(),
  } as never);
  if (!upsert.error) {
    await supabase.from("gallery_locks" as never).delete().eq("wedding_id", weddingId).eq("locked_by_role", "couple");
    const coupleLocks = state.locks.filter((lock) => lock.lockedByRole === "couple");
    if (coupleLocks.length) {
      const userId = (await supabase.auth.getUser()).data.user?.id;
      await supabase.from("gallery_locks" as never).insert(
        coupleLocks.map((lock) => ({
          wedding_id: weddingId,
          file_id: lock.fileId,
          moment: lock.moment,
          locked_by_role: "couple",
          photographer_name: "",
          locked_by: userId,
        })) as never,
      );
    }
    return "tables";
  }
  const { data: profile } = await supabase.from("wedding_profile").select("facts").eq("wedding_id", weddingId).maybeSingle();
  const facts = asRecord(profile?.facts ?? null);
  const nextFacts = { ...facts, [FALLBACK_KEY]: { ...state, persisted: "fallback" } };
  await supabase.from("wedding_profile").upsert({ wedding_id: weddingId, facts: nextFacts as Json, updated_at: new Date().toISOString() });
  return "fallback";
}

export async function saveVendorGalleryState(weddingId: string, vendorId: string, state: GalleryState): Promise<"tables" | "fallback"> {
  const supabase = await createClient();
  const probe = await supabase.from("gallery_settings" as never).select("wedding_id").eq("wedding_id", weddingId).maybeSingle();
  if (!probe.error) {
    await supabase.from("gallery_locks" as never).delete().eq("wedding_id", weddingId).eq("locked_by_role", "photographer");
    const photoLocks = state.locks.filter((lock) => lock.lockedByRole === "photographer");
    const userId = (await supabase.auth.getUser()).data.user?.id;
    if (photoLocks.length && userId) {
      await supabase.from("gallery_locks" as never).insert(
        photoLocks.map((lock) => ({
          wedding_id: weddingId,
          file_id: lock.fileId,
          moment: lock.moment,
          locked_by_role: "photographer",
          photographer_name: lock.photographerName,
          locked_by: userId,
        })) as never,
      );
    }
    for (const selection of state.selections) {
      await supabase.from("gallery_selections" as never).upsert({
        wedding_id: weddingId,
        product_key: selection.key,
        product_label: selection.label,
        quota_min: selection.quotaMin,
        quota_max: selection.quotaMax,
        extra_price_cents: selection.extraPriceCents,
        due_on: selection.dueOn,
        message: selection.message,
      } as never);
    }
    return "tables";
  }
  const note = `${TRACK_PREFIX}${JSON.stringify({ ...state, persisted: "fallback" })}`;
  const existing = await supabase.from("delivery_tracks").select("wedding_id").eq("wedding_id", weddingId).eq("vendor_id", vendorId).maybeSingle();
  if (existing.data) {
    await supabase.from("delivery_tracks").update({ note }).eq("wedding_id", weddingId).eq("vendor_id", vendorId);
  } else {
    await supabase.from("delivery_tracks").insert({
      wedding_id: weddingId,
      vendor_id: vendorId,
      promised_on: new Date().toISOString().slice(0, 10),
      note,
    });
  }
  return "fallback";
}

export async function recordGalleryProof(input: {
  weddingId: string;
  kind: GalleryProof["kind"];
  productKey?: string | null;
  actorId: string;
  actorName: string;
  payload: GalleryProof["payload"];
}): Promise<void> {
  const supabase = await createClient();
  const inserted = await supabase.from("gallery_proofs" as never).insert({
    wedding_id: input.weddingId,
    kind: input.kind,
    product_key: input.productKey ?? null,
    actor_id: input.actorId,
    actor_name: input.actorName,
    payload: input.payload,
    recorded_at: new Date().toISOString(),
  } as never);
  if (!inserted.error) return;
  const state = await loadGalleryState(input.weddingId);
  state.proofs = [
    {
      kind: input.kind,
      productKey: input.productKey ?? null,
      actorName: input.actorName,
      recordedAt: new Date().toISOString(),
      payload: input.payload,
    },
    ...state.proofs,
  ];
  if (input.kind === "bat") {
    state.batApprovedAt = new Date().toISOString();
    state.batApprovedBy = input.actorName;
  }
  await saveCoupleGalleryState(input.weddingId, state);
}
