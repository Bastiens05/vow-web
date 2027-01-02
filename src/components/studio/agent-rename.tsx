"use client";

import { useActionState, useState } from "react";
import { AGENT_DOMAINS, assistantInitial, type AgentAssistantNames } from "@/lib/domain/agent-assistants";
import { renameAgentAssistantState } from "@/server/actions/agent-names";

export function AgentRename({ names, ready }: { names: AgentAssistantNames; ready: boolean }) {
  const [open, setOpen] = useState<string | null>(null);
  const [state, action, pending] = useActionState(renameAgentAssistantState, {});
  return (
    <div className="rename-list">
      {AGENT_DOMAINS.map((domain) => (
        <div className="rename-row" key={domain.id}>
          <span className="initial">{assistantInitial(names[domain.id])}</span>
          <div>
            <b>{names[domain.id]}</b>
            <small>Assistante IA</small>
            <em>{domain.domain}</em>
          </div>
          {ready ? (
            <button className="btn small" type="button" onClick={() => setOpen(open === domain.id ? null : domain.id)}>
              Renommer
            </button>
          ) : (
            <button className="btn small" type="button" disabled>
              Renommer
            </button>
          )}
          {ready && open === domain.id ? (
            <form action={action} className="rename-form">
              <input type="hidden" name="domain" value={domain.id} />
              <input name="name" maxLength={20} defaultValue={names[domain.id]} aria-label={`Prénom de l’assistante ${domain.domain}`} />
              <button className="btn small primary" type="submit" disabled={pending}>
                Enregistrer
              </button>
              {state.success ? <p role="status">{state.success}</p> : null}
              {state.error ? <p role="alert">{state.error}</p> : null}
            </form>
          ) : null}
        </div>
      ))}
      {ready ? null : <p className="fine">Le renommage sera disponible après la mise à jour de la base.</p>}
    </div>
  );
}
