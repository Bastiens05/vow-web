"use client";

import { useState } from "react";
import { ActivityFields } from "@/components/studio/activity-fields";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { LegalStatus } from "@/lib/domain/activity-profile";
import type { UrssafNature } from "@/lib/domain/urssaf";
import { saveVendorActivity } from "@/server/actions/activity";

export function ActivityComplete() {
  const [legalStatus, setLegalStatus] = useState<LegalStatus | "">("");
  const [urssafNature, setUrssafNature] = useState<UrssafNature | "">("");
  const [vatFranchise, setVatFranchise] = useState<"oui" | "non" | "">("");
  const [hasAccountant, setHasAccountant] = useState<"oui" | "non" | "">("");
  const ready = Boolean(legalStatus && urssafNature && vatFranchise && hasAccountant);

  return (
    <Card>
      <h2 className="text-xl font-semibold tracking-tight">Votre activité</h2>
      <p className="mt-2 text-sm leading-6 text-muted">
        Indiquez le statut, la catégorie de cotisations, la franchise de TVA et l&apos;expert-comptable. Rien n&apos;est déclaré ni envoyé.
      </p>
      <form action={saveVendorActivity} className="mt-4 grid gap-4">
        <ActivityFields
          legalStatus={legalStatus}
          urssafNature={urssafNature}
          vatFranchise={vatFranchise}
          hasAccountant={hasAccountant}
          onLegalStatus={setLegalStatus}
          onUrssafNature={setUrssafNature}
          onVatFranchise={setVatFranchise}
          onHasAccountant={setHasAccountant}
        />
        <Button type="submit" disabled={!ready}>
          Enregistrer ces réponses
        </Button>
      </form>
    </Card>
  );
}
