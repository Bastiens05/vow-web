"use client";

import { useActionState, useMemo, useState } from "react";
import { Alert } from "@/components/ui/alert";
import {
  bpsToPercentInput,
  centsToEurosInput,
  compareFormulas,
  DEFAULT_SOCIAL_CHARGES_BPS,
  EMPTY_TRUE_PRICE,
  eurosToCents,
  formatPriceEuros,
  percentToBps,
  type TruePriceInputs,
} from "@/lib/domain/true-price";
import type { ActionState } from "@/server/actions/auth";
import { saveTruePriceInputs } from "@/server/actions/true-price";

const STEPS = [
  { id: "net", title: "Revenu net annuel voulu", hint: "Ce que vous voulez vraiment garder sur l'année." },
  { id: "charges", title: "Taux de charges sociales", hint: "Défaut micro-entreprise BNC : 21,2 % + CFP 0,2 %." },
  { id: "fixed", title: "Frais fixes annuels", hint: "Amortissement du matériel, logiciels, assurance, etc." },
  { id: "weddings", title: "Mariages par an", hint: "Le nombre de mariages que vous comptez vraiment faire." },
  { id: "variable", title: "Coûts par mariage", hint: "Album, assistant, labo, emballage, envoi, déplacements." },
  { id: "result", title: "Votre vrai prix", hint: "Le minimum par mariage, puis chaque formule comparée à ce seuil." },
] as const;

const initial: ActionState = {};

export function TruePriceCalculator({
  saved,
  formulas,
}: {
  saved: TruePriceInputs | null;
  formulas: { id: string; title: string; priceCents: number }[];
}) {
  const start = saved ?? EMPTY_TRUE_PRICE;
  const [step, setStep] = useState(0);
  const [net, setNet] = useState(centsToEurosInput(start.desiredAnnualNetCents));
  const [charges, setCharges] = useState(bpsToPercentInput(start.socialChargesBps || DEFAULT_SOCIAL_CHARGES_BPS));
  const [fixed, setFixed] = useState(centsToEurosInput(start.annualFixedCostsCents));
  const [weddings, setWeddings] = useState(start.weddingsPerYear ? String(start.weddingsPerYear) : "");
  const [album, setAlbum] = useState(centsToEurosInput(start.variableAlbumCents));
  const [assistant, setAssistant] = useState(centsToEurosInput(start.variableAssistantCents));
  const [lab, setLab] = useState(centsToEurosInput(start.variableLabCents));
  const [packaging, setPackaging] = useState(centsToEurosInput(start.variablePackagingCents));
  const [shipping, setShipping] = useState(centsToEurosInput(start.variableShippingCents));
  const [travel, setTravel] = useState(centsToEurosInput(start.variableTravelCents));
  const [state, action, pending] = useActionState(saveTruePriceInputs, initial);

  const inputs: TruePriceInputs = useMemo(
    () => ({
      desiredAnnualNetCents: eurosToCents(net),
      socialChargesBps: percentToBps(charges),
      annualFixedCostsCents: eurosToCents(fixed),
      weddingsPerYear: Math.max(0, Math.floor(Number(weddings.replace(",", ".")) || 0)),
      variableAlbumCents: eurosToCents(album),
      variableAssistantCents: eurosToCents(assistant),
      variableLabCents: eurosToCents(lab),
      variablePackagingCents: eurosToCents(packaging),
      variableShippingCents: eurosToCents(shipping),
      variableTravelCents: eurosToCents(travel),
    }),
    [album, assistant, charges, fixed, lab, net, packaging, shipping, travel, weddings],
  );
  const compared = compareFormulas(formulas, inputs);
  const current = STEPS[step] ?? STEPS[0];

  return (
    <section className="group" style={{ marginBottom: 24 }}>
      <h3>Mon vrai prix</h3>
      <p className="fine">Une question à la fois. Le résultat reste indicatif, pour caler vos formules.</p>
      <p className="fine" style={{ marginTop: 8 }}>
        {step + 1} / {STEPS.length}
      </p>
      <h4 style={{ marginTop: 12, fontWeight: 400 }}>{current.title}</h4>
      <p className="fine">{current.hint}</p>
      <form
        action={action}
        className="form"
        style={{ marginTop: 16 }}
        onSubmit={(event) => {
          if (step !== STEPS.length - 1) event.preventDefault();
        }}
      >
        <input type="hidden" name="net" value={net} />
        <input type="hidden" name="charges" value={charges} />
        <input type="hidden" name="fixed" value={fixed} />
        <input type="hidden" name="weddings" value={weddings} />
        <input type="hidden" name="album" value={album} />
        <input type="hidden" name="assistant" value={assistant} />
        <input type="hidden" name="lab" value={lab} />
        <input type="hidden" name="packaging" value={packaging} />
        <input type="hidden" name="shipping" value={shipping} />
        <input type="hidden" name="travel" value={travel} />
        {current.id === "net" ? (
          <div className="field">
            <label htmlFor="vrai-prix-net">Revenu net annuel (€)</label>
            <input id="vrai-prix-net" inputMode="decimal" value={net} onChange={(event) => setNet(event.target.value)} />
          </div>
        ) : null}
        {current.id === "charges" ? (
          <div className="field">
            <label htmlFor="vrai-prix-charges">Taux (%)</label>
            <input id="vrai-prix-charges" inputMode="decimal" value={charges} onChange={(event) => setCharges(event.target.value)} />
          </div>
        ) : null}
        {current.id === "fixed" ? (
          <div className="field">
            <label htmlFor="vrai-prix-fixed">Frais fixes annuels (€)</label>
            <input id="vrai-prix-fixed" inputMode="decimal" value={fixed} onChange={(event) => setFixed(event.target.value)} />
          </div>
        ) : null}
        {current.id === "weddings" ? (
          <div className="field">
            <label htmlFor="vrai-prix-weddings">Nombre de mariages</label>
            <input id="vrai-prix-weddings" inputMode="numeric" value={weddings} onChange={(event) => setWeddings(event.target.value)} />
          </div>
        ) : null}
        {current.id === "variable" ? (
          <div className="grid gap-3">
            <CostField id="album" label="Album" value={album} onChange={setAlbum} />
            <CostField id="assistant" label="Assistant" value={assistant} onChange={setAssistant} />
            <CostField id="lab" label="Labo" value={lab} onChange={setLab} />
            <CostField id="packaging" label="Emballage" value={packaging} onChange={setPackaging} />
            <CostField id="shipping" label="Envoi" value={shipping} onChange={setShipping} />
            <CostField id="travel" label="Déplacements" value={travel} onChange={setTravel} />
          </div>
        ) : null}
        {current.id === "result" ? (
          <div>
            {compared.minimumCents == null ? (
              <p>Indiquez un nombre de mariages supérieur à zéro, et un taux de charges inférieur à 100 %.</p>
            ) : (
              <>
                <p className="fine">Prix minimum par mariage</p>
                <p style={{ fontSize: 32, fontWeight: 300, letterSpacing: "-0.03em" }}>{formatPriceEuros(compared.minimumCents)}</p>
                <p className="fine">TVA non applicable, art. L.233-3 du CIBS.</p>
                <ul style={{ marginTop: 16, display: "grid", gap: 10 }}>
                  {compared.rows.length === 0 ? <li className="fine">Ajoutez une formule pour la comparer.</li> : null}
                  {compared.rows.map((row) => (
                    <li key={row.id} className="row">
                      <span
                        aria-hidden
                        style={{
                          width: 10,
                          height: 10,
                          borderRadius: 99,
                          background: row.tone === "green" ? "#1f6b45" : row.tone === "orange" ? "#c47b2b" : "#9f3a32",
                          flex: "none",
                        }}
                      />
                      <div className="grow">
                        {row.title}
                        <small>
                          Marge {formatPriceEuros(row.marginCents)} · prix {formatPriceEuros(row.priceCents)}
                        </small>
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        ) : null}
        <div className="savebar" style={{ marginTop: 18 }}>
          {step > 0 ? (
            <button className="btn" type="button" onClick={() => setStep((value) => value - 1)}>
              Retour
            </button>
          ) : null}
          {step < STEPS.length - 1 ? (
            <button
              key="continuer"
              className="btn primary"
              type="button"
              style={{ background: "#6b7f62", color: "#fff" }}
              onClick={() => setStep((value) => value + 1)}
            >
              Continuer
            </button>
          ) : (
            <button
              key="enregistrer"
              className="btn primary"
              type="submit"
              disabled={pending}
              style={{ background: "#6b7f62", color: "#fff" }}
            >
              {pending ? "Enregistrement…" : "Enregistrer"}
            </button>
          )}
        </div>
      </form>
      {state.error ? (
        <div style={{ marginTop: 12 }}>
          <Alert>{state.error}</Alert>
        </div>
      ) : null}
      {state.success ? (
        <div style={{ marginTop: 12 }}>
          <Alert tone="success">{state.success}</Alert>
        </div>
      ) : null}
    </section>
  );
}

function CostField({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="field">
      <label htmlFor={`vrai-prix-${id}`}>{label} (€)</label>
      <input id={`vrai-prix-${id}`} inputMode="decimal" value={value} onChange={(event) => onChange(event.target.value)} />
    </div>
  );
}
