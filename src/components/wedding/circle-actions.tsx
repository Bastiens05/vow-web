"use client";

import { useActionState, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { confirmCircleFacts, removeCircleVendor } from "@/server/actions/circle";
import type { ActionState } from "@/server/actions/auth";

export function RemoveVendorButton({ weddingId, vendorUserId, name }: { weddingId: string; vendorUserId: string; name: string }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(
    (_prev: ActionState) => removeCircleVendor(weddingId, vendorUserId),
    {} as ActionState,
  );
  return (
    <form action={action}>
      {open ? (
        <p className="mb-2 text-sm text-muted">
          {name} perd l&apos;accès au Jour J et aux infos partagées. Ses messages privés restent archivés.
        </p>
      ) : null}
      <button
        type={open ? "submit" : "button"}
        disabled={pending}
        className="inline-flex min-h-11 items-center rounded-full border border-line px-3 text-sm"
        onClick={open ? undefined : () => setOpen(true)}
      >
        {pending ? "Retrait…" : open ? "Confirmer le retrait" : "Retirer"}
      </button>
      {state.error ? <div className="mt-2"><Alert>{state.error}</Alert></div> : null}
      {state.success ? <div className="mt-2"><Alert tone="success">{state.success}</Alert></div> : null}
    </form>
  );
}

export function ConfirmFactsButton({ weddingId }: { weddingId: string }) {
  const [state, action, pending] = useActionState((_prev: ActionState) => confirmCircleFacts(weddingId), {} as ActionState);
  return (
    <form action={action} className="mt-4">
      <button type="submit" disabled={pending} className="inline-flex min-h-11 items-center rounded-full bg-ink px-4 text-ivory">
        {pending ? "Confirmation…" : "Confirmer ces informations"}
      </button>
      {state.error ? <div className="mt-2"><Alert>{state.error}</Alert></div> : null}
      {state.success ? <div className="mt-2"><Alert tone="success">{state.success}</Alert></div> : null}
    </form>
  );
}
