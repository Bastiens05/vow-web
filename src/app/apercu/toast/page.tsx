import { notFound } from "next/navigation";
import { AdminNoticeBell } from "@/components/admin/admin-notice-bell";

const BODY = "Nouveau compte prestataire : lea@example.com · Lieu de réception";

export default async function ToastApercu({ searchParams }: { searchParams: Promise<{ etat?: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const etat = (await searchParams).etat ?? "apres";
  return (
    <div className="min-h-dvh bg-ivory text-ink">
      <header className="flex h-14 items-center justify-between border-b border-line px-4">
        <p className="text-sm font-medium">Ringlink</p>
        {etat === "cloche" ? <AdminNoticeBell notices={[{ id: "1", body: BODY }]} startOpen /> : <span className="text-sm text-muted">Alertes</span>}
      </header>
      {etat === "avant" ? (
        <div role="status" className="mx-4 mb-2 mt-3 max-w-sm rounded-3xl bg-ink px-4 py-4 text-sm leading-6 text-ivory shadow-lg">
          <p>{BODY}</p>
          <button type="button" className="mt-2 text-xs text-ivory/80">
            Fermer
          </button>
        </div>
      ) : null}
      <main className="px-5 pt-8">
        <h1 className="text-3xl font-medium">Accueil</h1>
        <p className="mt-2 text-sm text-muted">
          {etat === "avant"
            ? "Bandeau affiché à chaque connexion."
            : "Les inscriptions n'apparaissent plus ici."}
        </p>
      </main>
    </div>
  );
}
