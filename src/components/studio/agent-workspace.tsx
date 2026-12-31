"use client";

import Link from "next/link";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  AGENT_AI_NOTICE,
  STATEMENT_LINES,
  agentActionsFor,
  consultAccount,
  matchTicket,
  receiveTicket,
  recordToll,
  resetScenario,
  scenarioReached,
  ticketSourceLabel,
  validateAction,
  validateMatch,
  type TicketSource,
} from "@/lib/domain/agent-work";
import { usePreviewWork } from "@/components/studio/preview-work";

export function AgentWorkspace({ photo, example = false }: { photo: boolean; example?: boolean }) {
  if (example) return <ExampleAgentWorkspace photo={photo} />;
  return (
    <div className="grid gap-4">
      <Card>
        <p className="text-sm text-muted">État de l&apos;agent</p>
        <h2 className="mt-1 text-3xl font-semibold tracking-tight">Il prépare. Vous validez.</h2>
        <p className="mt-3 text-sm leading-6 text-muted">{AGENT_AI_NOTICE}</p>
        <dl className="mt-5 grid grid-cols-3 gap-3 text-center">
          <div>
            <dt className="text-sm text-muted">À valider</dt>
            <dd className="mt-1 text-3xl">0</dd>
          </div>
          <div>
            <dt className="text-sm text-muted">Validé</dt>
            <dd className="mt-1 text-3xl">0</dd>
          </div>
          <div>
            <dt className="text-sm text-muted">Comptes</dt>
            <dd className="mt-1 text-3xl">0</dd>
          </div>
        </dl>
        <p className="mt-5 text-sm leading-6 text-muted">Rien à valider pour l&apos;instant.</p>
      </Card>

      <Card>
        <p className="text-sm text-muted">Réglages de l&apos;agent</p>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight">Comptes confiés</h2>
        <p className="mt-3 text-sm leading-6 text-muted">
          Mail, banque professionnelle, tickets et portail URSSAF. Connexion autorisée, sans mot de passe stocké.
        </p>
        <div className="mt-5">
          <ButtonLink href="/agent/comptes" variant="secondary">
            Ouvrir les comptes confiés
          </ButtonLink>
        </div>
      </Card>
    </div>
  );
}

function ExampleAgentWorkspace({ photo }: { photo: boolean }) {
  const [work, update] = usePreviewWork();
  const actions = agentActionsFor(photo);
  const pending = actions.filter((item) => !work.validatedActions.includes(item.id)).length;
  const validated = actions.length - pending;

  return (
    <div className="grid gap-4">
      <Card>
        <p className="text-sm text-muted">État de l&apos;agent</p>
        <h2 className="mt-1 text-3xl font-semibold tracking-tight">Il prépare. Vous validez.</h2>
        <p className="mt-3 text-sm leading-6 text-muted">{AGENT_AI_NOTICE}</p>
        <dl className="mt-5 grid grid-cols-3 gap-3 text-center">
          <div>
            <dt className="text-sm text-muted">À valider</dt>
            <dd className="mt-1 text-3xl">{pending}</dd>
          </div>
          <div>
            <dt className="text-sm text-muted">Validé</dt>
            <dd className="mt-1 text-3xl">{validated}</dd>
          </div>
          <div>
            <dt className="text-sm text-muted">Comptes</dt>
            <dd className="mt-1 text-3xl">{work.preparedConnections.length}</dd>
          </div>
        </dl>
      </Card>

      <Card>
        <p className="text-sm text-muted">Réglages de l&apos;agent</p>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight">Comptes confiés</h2>
        <p className="mt-3 text-sm leading-6 text-muted">
          Mail, banque professionnelle, tickets et portail URSSAF. Connexion autorisée, sans mot de passe stocké.
        </p>
        <div className="mt-5">
          <ButtonLink href="/agent/comptes" variant="secondary">
            Ouvrir les comptes confiés
          </ButtonLink>
        </div>
      </Card>

      <Card>
        <p className="text-sm text-muted">Suivi du compte professionnel</p>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight">Péage et ticket</h2>
        <p className="mt-3 text-sm leading-6 text-muted">
          L&apos;agent consulte le compte, repère le péage, puis rapproche le ticket. Le relevé ne contient pas le justificatif.
        </p>
        {work.scenario === "idle" ? (
          <div className="mt-4">
            <Button type="button" onClick={() => update(consultAccount(work))}>
              Laisser l&apos;agent consulter le compte
            </Button>
          </div>
        ) : (
          <ul className="mt-4 grid gap-2 text-sm">
            {STATEMENT_LINES.map((line) => (
              <li key={line.id} className="flex justify-between gap-3 border-b border-line py-2">
                <span>
                  {line.label}
                  <span className="mt-0.5 block text-muted">{line.note}</span>
                </span>
                <span>{line.amount}</span>
              </li>
            ))}
          </ul>
        )}
        {work.scenario === "consulted" ? (
          <div className="mt-4 grid gap-3">
            <p className="text-sm leading-6 text-muted">
              L&apos;agent a repéré le péage A10. Le ticket n&apos;est pas dans le relevé. Validez l&apos;enregistrement du mouvement.
            </p>
            <Button type="button" onClick={() => update(recordToll(work))}>
              Valider l&apos;enregistrement
            </Button>
          </div>
        ) : null}
        {work.scenario === "recorded" ? (
          <div className="mt-4 grid gap-3">
            <p className="text-sm leading-6 text-muted">Le ticket arrive ensuite par photo, mail ou reçu électronique.</p>
            <div className="flex flex-wrap gap-2">
              {(["photo", "mail", "receipt"] as TicketSource[]).map((source) => (
                <button
                  key={source}
                  type="button"
                  className="auth-chip"
                  onClick={() => update(receiveTicket(work, source))}
                >
                  {ticketSourceLabel(source)}
                </button>
              ))}
            </div>
          </div>
        ) : null}
        {work.scenario === "ticket" ? (
          <div className="mt-4 grid gap-3">
            <p className="text-sm leading-6 text-muted">
              Ticket reçu par {work.ticketSource ? ticketSourceLabel(work.ticketSource).toLowerCase() : "justificatif"}. L&apos;agent peut le rapprocher du mouvement.
            </p>
            <Button type="button" onClick={() => update(matchTicket(work))}>
              Laisser l&apos;agent rapprocher
            </Button>
          </div>
        ) : null}
        {work.scenario === "matched" ? (
          <div className="mt-4 grid gap-3">
            <p className="text-sm leading-6 text-muted">Mouvement et ticket sont rapprochés. Vérifiez, puis validez.</p>
            <Button type="button" onClick={() => update(validateMatch(work))}>
              Valider le rapprochement
            </Button>
          </div>
        ) : null}
        {scenarioReached(work.scenario, "validated") ? (
          <p className="mt-4 text-sm">Rapprochement validé. Rien n&apos;a été envoyé au comptable.</p>
        ) : null}
        {work.scenario !== "idle" ? (
          <button type="button" className="mt-4 text-sm text-muted underline" onClick={() => update(resetScenario(work))}>
            Recommencer le scénario
          </button>
        ) : null}
      </Card>

      <ul className="grid gap-3">
        {actions.map((item) => {
          const done = work.validatedActions.includes(item.id);
          return (
            <li key={item.id}>
              <Card>
                <p className="text-sm font-medium text-accent">Préparé par l&apos;agent</p>
                <h2 className="mt-2 text-xl font-semibold tracking-tight">{item.title}</h2>
                <p className="mt-2 text-sm leading-6 text-muted">{item.did}</p>
                <p className="mt-2 text-sm leading-6 text-muted">{item.waiting}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {done ? (
                    <p className="text-sm">Validé. Rien n&apos;a été envoyé.</p>
                  ) : (
                    <Button type="button" onClick={() => update(validateAction(work, item.id))}>
                      Valider
                    </Button>
                  )}
                  <Link href={item.href} className="inline-flex min-h-12 items-center text-sm underline">
                    Ouvrir
                  </Link>
                </div>
              </Card>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
