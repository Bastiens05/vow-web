"use client";

import { useState } from "react";
import { AGENT_DOMAINS, assistantInitial, type AgentAssistantNames, type AgentDomain } from "@/lib/domain/agent-assistants";
import { ASSISTANT_UNAVAILABLE } from "@/lib/domain/assistant";
import { renameAgentAssistant } from "@/server/actions/agent-names";

type Turn = { role: "user" | "assistant"; text: string; assistant?: string; draft?: boolean };

export function AgentChat({ names, ready }: { names: AgentAssistantNames; ready: boolean }) {
  const [domain, setDomain] = useState<AgentDomain>("finances");
  const [question, setQuestion] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [pending, setPending] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const current = AGENT_DOMAINS.find((item) => item.id === domain) ?? AGENT_DOMAINS[0];

  async function ask(text: string) {
    const trimmed = text.trim();
    if (!trimmed || pending) return;
    setQuestion("");
    setTurns((items) => [...items, { role: "user", text: trimmed }]);
    setPending(true);
    try {
      const response = await fetch("/api/agent/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: trimmed }),
      });
      const payload = (await response.json().catch(() => ({}))) as { answer?: string; error?: string; assistant?: string; draftId?: string | null };
      setTurns((items) => [
        ...items,
        {
          role: "assistant",
          text: payload.answer || payload.error || ASSISTANT_UNAVAILABLE,
          assistant: payload.assistant || names[domain],
          draft: Boolean(payload.draftId),
        },
      ]);
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="chatmain" aria-label="Discussion avec l’assistante IA">
      <div className="domains">
        {AGENT_DOMAINS.map((item) => (
          <div key={item.id} className={item.id === domain ? "domain on" : "domain"}>
            <button type="button" className="domain-pick" onClick={() => setDomain(item.id)}>
              <span className="initial">{assistantInitial(names[item.id])}</span>
              <span>
                <b>{names[item.id]}</b>
                <small>Assistante IA</small>
              </span>
            </button>
            {ready ? (
              <button className="btn small" type="button" onClick={() => { setDomain(item.id); setRenaming(true); }}>
                Renommer
              </button>
            ) : (
              <button className="btn small" type="button" disabled>
                Renommer
              </button>
            )}
          </div>
        ))}
      </div>
      {ready && renaming ? (
        <form action={renameAgentAssistant} className="rename-form">
          <input type="hidden" name="domain" value={domain} />
          <input name="name" maxLength={20} defaultValue={names[domain]} aria-label="Prénom de l’assistante" />
          <button className="btn small primary" type="submit">
            Enregistrer
          </button>
        </form>
      ) : null}
      {ready ? null : <p className="fine">Le renommage sera disponible après la mise à jour de la base.</p>}
      <div className="chatscroll" aria-live="polite">
        {turns.length === 0 ? (
          <div className="ai">
            <div className="who">
              <span className="ia">IA</span>
              {names[domain]} · Assistante IA
            </div>
            <p>Vous échangez avec l’assistante IA de Ringlink. Les réponses portent sur vos données uniquement.</p>
          </div>
        ) : null}
        {turns.map((turn, index) =>
          turn.role === "user" ? (
            <div className="me" key={index}>
              <p>{turn.text}</p>
            </div>
          ) : (
            <div className="ai" key={index}>
              <div className="who">
                <span className="ia">IA</span>
                {turn.assistant} · Assistante IA
              </div>
              <p>{turn.text}</p>
              {turn.draft ? <p className="fine">Brouillon placé dans À valider. Rien n’a été envoyé.</p> : null}
            </div>
          ),
        )}
      </div>
      <div className="composer-area">
        <div className="quick" aria-label={`Questions ${current.domain}`}>
          {current.questions.map((item) => (
            <button key={item} type="button" onClick={() => ask(item)}>
              {item}
            </button>
          ))}
        </div>
        <form
          className="composer"
          onSubmit={(event) => {
            event.preventDefault();
            void ask(question);
          }}
        >
          <label htmlFor="agent-chat" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden" }}>
            Message à l’assistante IA
          </label>
          <textarea id="agent-chat" rows={1} placeholder="Écrire à l’assistante IA…" value={question} onChange={(event) => setQuestion(event.target.value)} />
          <button type="submit" aria-label="Envoyer la question" disabled={pending}>
            ↑
          </button>
        </form>
        <p className="cnote">L’assistante est une IA. Elle peut se tromper : vérifiez avant de valider.</p>
      </div>
    </section>
  );
}
