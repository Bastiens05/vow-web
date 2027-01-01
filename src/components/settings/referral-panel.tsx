import { referralSharePath } from "@/lib/domain/referral";
import { checkoutOrigin } from "@/lib/env";
import { ensureReferralCode } from "@/server/actions/referral";

export async function ReferralPanel() {
  const code = await ensureReferralCode();
  if (!code) {
    return (
      <p className="fine" style={{ marginTop: 18 }}>
        Le lien de parrainage s&apos;affichera après la mise à jour de la base.
      </p>
    );
  }
  const href = `${checkoutOrigin()}${referralSharePath(code)}`;
  return (
    <div className="group" style={{ marginTop: 18 }}>
      <h3>Parrainage</h3>
      <p className="fine">Un mois offert pour chaque prestataire recommandé qui s&apos;abonne.</p>
      <div className="row">
        <div className="grow">
          Code {code}
          <small>{href}</small>
        </div>
      </div>
    </div>
  );
}
