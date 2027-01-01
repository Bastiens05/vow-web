"use client";

import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { clearMarketingOptout, recordMarketingOptout } from "@/server/actions/account";

export function MarketingOptoutForm({ optedOut }: { optedOut: boolean }) {
  const action = optedOut ? clearMarketingOptout : recordMarketingOptout;
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form action={formAction} className="space-y-3">
      <p className="text-sm leading-6 text-muted">
        {optedOut
          ? "Vous ne recevez plus les e-mails marketing. Les messages liés à votre mariage restent envoyés."
          : "Les e-mails marketing peuvent être coupés ici. Cette désinscription ne concerne que votre adresse."}
      </p>
      {state.error ? <Alert>{state.error}</Alert> : null}
      {state.success ? <Alert tone="success">{state.success}</Alert> : null}
      <Button type="submit" variant="secondary" disabled={pending}>
        {pending ? "Enregistrement…" : optedOut ? "Recevoir à nouveau les e-mails marketing" : "Ne plus recevoir les e-mails marketing"}
      </Button>
    </form>
  );
}
