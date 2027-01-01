import { resolveCoupleWedding } from "@/server/couple-wedding";
import { listMyWeddings } from "@/server/data";
import { loadGalleryState } from "@/server/gallery-state";
import { setVendorShareConsent } from "@/server/actions/gallery";
import { requireSession } from "@/server/session";
import { Card } from "@/components/ui/card";

export async function CoupleShareSettings() {
  const session = await requireSession();
  const weddings = await listMyWeddings(session.userId);
  const wedding = await resolveCoupleWedding(weddings, session.userId);
  if (!wedding) return null;
  const state = await loadGalleryState(wedding.id);
  return (
    <Card className="space-y-3">
      <h2 className="text-lg font-semibold tracking-tight">Partage des photos</h2>
      <p className="text-sm leading-6 text-muted">
        Vos prestataires voient qui travaille sur votre mariage. L&apos;envoi de photos demande un accord distinct,
        modifiable à tout moment.
      </p>
      <form
        action={async (formData) => {
          "use server";
          await setVendorShareConsent(wedding.id, formData.get("consent") === "on");
        }}
      >
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" name="consent" defaultChecked={state.vendorShareConsent} />
          J&apos;autorise l&apos;envoi de photos de notre mariage à nos prestataires
        </label>
        <button className="mt-3 inline-flex min-h-11 items-center rounded-full bg-[#627556] px-4 text-sm text-white" type="submit">
          Enregistrer
        </button>
      </form>
    </Card>
  );
}
