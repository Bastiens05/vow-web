import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AccountNav } from "@/components/layout/account-nav";
import { Button, ButtonLink } from "@/components/ui/button";
import { FEEDBACK_CATEGORIES } from "@/lib/domain/beta-testers";
import { formatDateTime } from "@/lib/domain/format";
import { createClient } from "@/lib/supabase/server";
import { markBetaFeedbackTreated } from "@/server/actions/beta-testers";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "Avis testeurs" };

type FeedbackRow = {
  id: string;
  user_id: string;
  body: string;
  category: string;
  page_url: string;
  viewport: string;
  screenshot_path: string | null;
  status: "nouveau" | "traite";
  created_at: string;
};

export default async function AdminFeedbackPage({
  searchParams,
}: {
  searchParams: Promise<{ statut?: string; categorie?: string }>;
}) {
  const session = await requireSession();
  if (!session.isAdmin) redirect("/espace");
  const query = await searchParams;
  const supabase = await createClient();
  let request = supabase
    .from("beta_feedback" as never)
    .select("id, user_id, body, category, page_url, viewport, screenshot_path, status, created_at")
    .order("created_at", { ascending: false });
  if (query.statut === "nouveau" || query.statut === "traite") request = request.eq("status", query.statut);
  if (query.categorie) request = request.eq("category", query.categorie);
  const { data, error } = await request;
  const rows = (data ?? []) as FeedbackRow[];
  const shots = await Promise.all(
    rows.map(async (row) => {
      if (!row.screenshot_path) return null;
      const signed = await supabase.storage.from("beta-feedback").createSignedUrl(row.screenshot_path, 3600);
      return signed.data?.signedUrl ?? null;
    }),
  );

  return (
    <div className="mx-auto w-full max-w-5xl px-5 py-8">
      <AccountNav admin />
      <p className="text-xs font-medium text-gold-deep">Administration</p>
      <h1 className="mt-2 text-4xl font-semibold tracking-tight">Avis</h1>
      <p className="mt-2 text-sm text-muted">Retours des testeurs. Filtrez par statut ou par catégorie.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <ButtonLink href="/admin/avis" variant="secondary">
          Tous
        </ButtonLink>
        <ButtonLink href="/admin/avis?statut=nouveau" variant="secondary">
          Nouveau
        </ButtonLink>
        <ButtonLink href="/admin/avis?statut=traite" variant="secondary">
          Traité
        </ButtonLink>
        {FEEDBACK_CATEGORIES.map((item) => (
          <ButtonLink key={item.id} href={`/admin/avis?categorie=${item.id}`} variant="secondary">
            {item.label}
          </ButtonLink>
        ))}
        <ButtonLink href="/admin/testeurs" variant="secondary">
          Testeurs
        </ButtonLink>
      </div>
      {error ? <p className="mt-6 text-sm text-muted">La migration du programme testeurs n&apos;est pas encore appliquée.</p> : null}
      <ul className="mt-8 grid gap-3">
        {rows.length === 0 && !error ? <li className="text-sm text-muted">Aucun avis.</li> : null}
        {rows.map((row, index) => (
          <li key={row.id} className="rounded-3xl border border-line bg-paper p-5">
            <p className="text-sm text-gold-deep">
              {row.category} · {row.status === "traite" ? "traité" : "nouveau"} · {formatDateTime(row.created_at)}
            </p>
            <p className="mt-2 text-sm leading-6">{row.body}</p>
            <p className="mt-2 text-xs text-muted">
              {row.page_url} · {row.viewport}
            </p>
            {shots[index] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={shots[index] ?? ""} alt="Capture jointe" className="mt-3 max-h-64 rounded-2xl border border-line" />
            ) : null}
            {row.status === "nouveau" ? (
              <form action={markBetaFeedbackTreated} className="mt-3">
                <input type="hidden" name="feedback_id" value={row.id} />
                <Button type="submit" variant="secondary">
                  Marquer traité
                </Button>
              </form>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
