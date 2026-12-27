"use client";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ENTRUSTED_ACCOUNTS, prepareConnection } from "@/lib/domain/agent-work";
import { usePreviewWork } from "@/components/studio/preview-work";

export function AgentAccounts() {
  const [work, update] = usePreviewWork();

  return (
    <div className="grid gap-4">
      <Card>
        <h2 className="text-xl font-semibold tracking-tight">Connexion autorisée</h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          Préférez une connexion autorisée au stockage d&apos;un mot de passe. Aucun mot de passe n&apos;est demandé ni conservé. Aucun compte réel n&apos;est branché. Chaque consultation reste à vérifier.
        </p>
      </Card>
      <ul className="grid gap-3">
        {ENTRUSTED_ACCOUNTS.map((account) => {
          const prepared = work.preparedConnections.includes(account.id);
          return (
            <li key={account.id}>
              <Card>
                <p className="text-sm text-muted">{prepared ? "Connexion préparée" : "Non connecté"}</p>
                <h2 className="mt-1 text-xl font-semibold tracking-tight">{account.label}</h2>
                <p className="mt-2 text-sm leading-6 text-muted">{account.detail}</p>
                {account.consultationOnly ? (
                  <p className="mt-2 text-sm leading-6 text-muted">Ce compte reste en consultation.</p>
                ) : null}
                {prepared ? (
                  <p className="mt-4 text-sm">Connexion autorisée à venir. Aucun identifiant n&apos;a été enregistré.</p>
                ) : (
                  <div className="mt-4">
                    <Button type="button" onClick={() => update(prepareConnection(work, account.id))}>
                      Préparer une connexion autorisée
                    </Button>
                  </div>
                )}
              </Card>
            </li>
          );
        })}
      </ul>
      <Card>
        <h2 className="text-xl font-semibold tracking-tight">Mandats et autorisations officielles</h2>
        <p className="mt-2 text-sm leading-6 text-muted">À venir. Ils ne sont pas construits dans cette preview.</p>
      </Card>
    </div>
  );
}
