"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { ActivityProfile } from "@/lib/domain/activity-profile";
import { legalStatusLabel } from "@/lib/domain/activity-profile";
import { URSSAF_RATES_2026, urssafContribution, type UrssafNature, type UrssafPeriod } from "@/lib/domain/urssaf";

export function UrssafBoard({ profile }: { profile: ActivityProfile | null }) {
  const [nature, setNature] = useState<UrssafNature | "">(profile?.urssafNature ?? "");
  const [period, setPeriod] = useState<UrssafPeriod>("trimestriel");
  const [collected, setCollected] = useState("0");
  const [prepared, setPrepared] = useState(false);
  const amount = Number(collected.replace(",", "."));
  const result = useMemo(() => {
    if (!nature || !Number.isFinite(amount)) return null;
    return urssafContribution(amount, nature);
  }, [amount, nature]);
  const micro = profile?.legalStatus === "auto_entreprise";

  return (
    <div className="grid gap-4">
      <Card>
        <h2 className="text-xl font-semibold tracking-tight">Nature de l&apos;activité</h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          Le taux dépend de la nature de l&apos;activité, pas seulement du métier. Le photographe de mariage est souvent en profession libérale, pas toujours.
          {profile ? ` Statut indiqué : ${legalStatusLabel(profile.legalStatus)}.` : ""}
        </p>
        {!micro && profile ? (
          <p className="mt-3 text-sm leading-6 text-muted">
            Les taux 2026 ci-dessous concernent le micro-entrepreneur. Pour une société, ils restent une préparation à vérifier, pas un calcul définitif.
          </p>
        ) : null}
        <div className="mt-4 grid gap-2">
          {(Object.keys(URSSAF_RATES_2026) as UrssafNature[]).map((key) => (
            <button
              key={key}
              type="button"
              className={nature === key ? "auth-chip auth-chip-on" : "auth-chip"}
              onClick={() => {
                setNature(key);
                setPrepared(false);
              }}
            >
              {URSSAF_RATES_2026[key].label} · {(URSSAF_RATES_2026[key].rate * 100).toFixed(1).replace(".", ",")} %
            </button>
          ))}
        </div>
      </Card>
      <Card>
        <h2 className="text-xl font-semibold tracking-tight">Préparation par l&apos;agent</h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          L&apos;agent prépare le calcul et la déclaration. Vous vérifiez le montant, puis vous validez. Rien n&apos;est déclaré ni payé.
        </p>
      </Card>
      <Card>
        <h2 className="text-xl font-semibold tracking-tight">Chiffre d&apos;affaires encaissé</h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          Le micro-entrepreneur déclare le chiffre encaissé, chaque mois ou chaque trimestre, même s&apos;il est nul.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {(["mensuel", "trimestriel"] as const).map((value) => (
            <button
              key={value}
              type="button"
              className={period === value ? "auth-chip auth-chip-on" : "auth-chip"}
              onClick={() => setPeriod(value)}
            >
              {value === "mensuel" ? "Chaque mois" : "Chaque trimestre"}
            </button>
          ))}
        </div>
        <label className="mt-4 grid gap-2 text-sm">
          Montant encaissé (€)
          <input
            inputMode="decimal"
            value={collected}
            onChange={(event) => {
              setCollected(event.target.value);
              setPrepared(false);
            }}
            className="auth-field min-h-14 rounded-2xl px-4 text-lg"
          />
        </label>
        {result ? (
          <p className="mt-4 text-lg">
            Cotisations estimées : {result.contributionEuros.toFixed(2).replace(".", ",")} €
            <span className="mt-1 block text-sm text-muted">
              {result.collectedEuros.toFixed(2).replace(".", ",")} € × {(result.rate * 100).toFixed(1).replace(".", ",")} % · déclaration {period}
            </span>
          </p>
        ) : (
          <p className="mt-4 text-sm text-muted">Choisissez la nature de l&apos;activité pour calculer.</p>
        )}
        <div className="mt-4">
          {prepared ? (
            <p className="text-sm">Déclaration préparée. Rien n&apos;a été transmis à l&apos;URSSAF.</p>
          ) : (
            <Button type="button" disabled={!result} onClick={() => setPrepared(true)}>
              Préparer la déclaration
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}
