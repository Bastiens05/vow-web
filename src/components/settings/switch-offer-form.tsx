import { requestSwitchOffer } from "@/server/actions/switch-offer";

export function SwitchOfferForm() {
  return (
    <form action={requestSwitchOffer} className="mt-6 grid gap-3 rounded-3xl border border-line bg-paper p-5">
      <p className="text-sm font-medium">3 mois offerts en venant d&apos;un autre logiciel</p>
      <p className="text-sm leading-6 text-muted">
        Demande pendant l&apos;essai, avant tout paiement. Un justificatif d&apos;abonnement payant est requis. Cette offre ne se cumule pas avec le tarif fondateur. Aucune carte n&apos;est demandée, et rien n&apos;est prélevé à la fin.
      </p>
      <label className="grid gap-1 text-sm">
        Formule
        <select name="plan" className="rounded-xl border border-line bg-paper px-3 py-2" defaultValue="pro">
          <option value="essentiel">Essentiel</option>
          <option value="pro">Pro</option>
          <option value="studio">Studio</option>
        </select>
      </label>
      <label className="grid gap-1 text-sm">
        Justificatif
        <textarea
          name="proof"
          required
          minLength={8}
          rows={3}
          className="rounded-xl border border-line bg-paper px-3 py-2"
          placeholder="Facture ou reçu, période couverte. Masquez les coordonnées bancaires."
        />
      </label>
      <button type="submit" className="rounded-full border border-line px-4 py-2 text-sm">
        Demander les 3 mois offerts
      </button>
    </form>
  );
}
