"use client";

import { useActionState } from "react";
import { saveScoutNotes } from "@/server/actions/scout";

export function ScoutNotesForm({
  weddingId,
  notes,
  lightMorning,
  lightGolden,
}: {
  weddingId: string;
  notes: string;
  lightMorning: string;
  lightGolden: string;
}) {
  const [state, action, pending] = useActionState(saveScoutNotes, {});
  return (
    <form action={action} className="two">
      <input type="hidden" name="wedding_id" value={weddingId} />
      <section>
        <h2>Lumière</h2>
        <label className="row">
          <span className="time" style={{ width: 96 }}>
            Matin
          </span>
          <input className="grow" name="light_morning" defaultValue={lightMorning} placeholder="Lumière douce" />
        </label>
        <label className="row">
          <span className="time" style={{ width: 96 }}>
            Heure dorée
          </span>
          <input className="grow" name="light_golden" defaultValue={lightGolden} placeholder="À relever sur place" />
        </label>
      </section>
      <section>
        <h2>Notes de repérage</h2>
        <p className="muted">Ce repérage est réutilisable pour tous vos mariages dans ce lieu.</p>
        <textarea name="notes" defaultValue={notes} rows={6} style={{ width: "100%", background: "#f5f1e8", color: "#1f2a22" }} />
        <button className="btn" type="submit" disabled={pending}>
          {pending ? "Enregistrement…" : "Enregistrer"}
        </button>
        {state.success ? <p role="status">{state.success}</p> : null}
        {state.error ? <p role="alert">{state.error}</p> : null}
      </section>
    </form>
  );
}
