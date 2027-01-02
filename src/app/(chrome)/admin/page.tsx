import type { Metadata } from "next";
import { AccountNav } from "@/components/layout/account-nav";
import { redirect } from "next/navigation";
import { TesterOfferBoard, type TesterGrantRow } from "@/components/admin/tester-offer-board";
import { decideSwitchOffer } from "@/server/actions/switch-offer";
import { serviceClient } from "@/server/service";
import { DecideReviewForm } from "@/components/reviews/decide-review-form";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatLongDate } from "@/lib/domain/format";
import { reviewFlagLabel } from "@/lib/domain/reviews";
import { categoryLabel } from "@/lib/domain/categories";
import type { VendorCategory } from "@/lib/domain/categories";
import { vendorAccess } from "@/lib/domain/billing";
import { effectiveVendorPlan, isVendorPlan, planLabel } from "@/lib/domain/plans";
import { FOUNDERS_LIMIT } from "@/lib/domain/founders";
import { loadFoundersOffer } from "@/server/founders";
import {
  countSubscriberKpis,
  payingGoalLabel,
  subscriberKpiBucket,
  type SubscriberKpiInput,
} from "@/lib/domain/subscriber-kpis";
import { createClient } from "@/lib/supabase/server";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "Administration" };

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string; trade?: string; plan?: string }>;
}) {
  const query = await searchParams;
  const session = await requireSession();
  if (!session.isAdmin) redirect("/espace");
  const supabase = await createClient();
  const [{ data: vendors }, { data: bills }, { data: profiles }, { data: grants }, { data: notices }, { data: admins }, flaggedResult] = await Promise.all([
    supabase.from("vendor_profiles").select("id, business_name, category, city, user_id, weddings_per_year").order("business_name"),
    supabase.from("vendor_billing").select("vendor_id, status, trial_ends_at, tester_until, trial_started_at, plan, comped"),
    supabase.from("profiles").select("id, email, full_name, role, created_at").order("created_at", { ascending: false }),
    supabase.from("tester_grants").select("id, email, first_name, last_name, trade, plan, free_until, discount_percent, grant_type, status, token, created_at").order("created_at", { ascending: false }),
    supabase.from("grant_notices").select("grant_id, activated_at"),
    supabase.from("admins").select("user_id"),
    supabase
      .from("reviews")
      .select("id, rating, body, status, created_at, flag_reason, flag_comment, vendor_id")
      .eq("status", "flagged")
      .order("flagged_at", { ascending: false }),
  ]);
  const flaggedReviews = flaggedResult.error ? [] : (flaggedResult.data ?? []);
  const adminDb = serviceClient();
  const switchOffers = adminDb
    ? ((await adminDb.from("switch_offers").select("id, vendor_id, siren, plan, proof_note, status, created_at").eq("status", "pending").order("created_at")).data ?? [])
    : [];
  const pendingGrants = new Set((notices ?? []).filter((notice) => !notice.activated_at).map((notice) => notice.grant_id));
  const billByVendor = new Map((bills ?? []).map((bill) => [bill.vendor_id, bill]));
  const profileById = new Map((profiles ?? []).map((profile) => [profile.id, profile]));
  const vendorByUser = new Map((vendors ?? []).map((vendor) => [vendor.user_id, vendor]));
  const adminIds = new Set((admins ?? []).map((row) => row.user_id));
  const kpiRows: SubscriberKpiInput[] = (vendors ?? []).map((vendor) => {
    const bill = billByVendor.get(vendor.id);
    const person = profileById.get(vendor.user_id);
    return {
      status: bill?.status ?? null,
      comped: Boolean(bill?.comped),
      testerUntil: bill?.tester_until ?? null,
      isAdmin: adminIds.has(vendor.user_id),
      email: person?.email ?? null,
    };
  });
  const kpis = countSubscriberKpis(kpiRows);
  const founders = await loadFoundersOffer();
  const founderPlaces = founders?.taken ?? 0;
  const offeredAccounts = (vendors ?? []).filter((_, index) => subscriberKpiBucket(kpiRows[index] ?? {}) === "offered");
  const testerAccounts = (vendors ?? []).filter((_, index) => subscriberKpiBucket(kpiRows[index] ?? {}) === "tester");
  const recent = (profiles ?? []).slice(0, 12);

  return (
    <div className="mx-auto w-full max-w-5xl px-5 py-8">
      <AccountNav admin />
      <p className="text-xs font-medium text-gold-deep">Administration</p>
      <h1 className="mt-2 text-4xl font-semibold tracking-tight">Prestataires</h1>
      <p className="mt-2 text-sm text-muted">Essais, abonnements et invitations.</p>
      <p className="mt-3 flex flex-wrap gap-3 text-sm">
        <a href="/admin/testeurs" className="underline">Programme testeurs</a>
        <a href="/admin/avis" className="underline">Avis</a>
      </p>
      <section className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <p className="text-xs font-medium text-gold-deep">Abonnés payants</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight">{kpis.paying}</p>
          <p className="mt-1 text-sm text-muted">Objectif 300 · {payingGoalLabel(kpis.paying)}</p>
        </Card>
        <Card>
          <p className="text-xs font-medium text-gold-deep">Places fondateurs</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight">{founderPlaces} / {FOUNDERS_LIMIT}</p>
          <p className="mt-1 text-sm text-muted">Uniquement les abonnements payants.</p>
        </Card>
        <Card>
          <p className="text-xs font-medium text-gold-deep">Accès offerts</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight">{kpis.offered}</p>
          <p className="mt-1 text-sm text-muted">Hors compteur d&apos;abonnés.</p>
        </Card>
        <Card>
          <p className="text-xs font-medium text-gold-deep">Testeurs</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight">{kpis.testers}</p>
          <p className="mt-1 text-sm text-muted">Studio 90 jours, comptés après paiement.</p>
        </Card>
      </section>
      {offeredAccounts.length > 0 ? (
        <section className="mt-6">
          <h2 className="text-lg font-semibold tracking-tight">Accès offerts</h2>
          <ul className="mt-3 grid gap-2 text-sm">
            {offeredAccounts.map((vendor) => {
              const person = profileById.get(vendor.user_id);
              return (
                <li key={vendor.id}>
                  {vendor.business_name} · {person?.email ?? "—"}
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
      {testerAccounts.length > 0 ? (
        <section className="mt-6">
          <h2 className="text-lg font-semibold tracking-tight">Testeurs</h2>
          <ul className="mt-3 grid gap-2 text-sm">
            {testerAccounts.map((vendor) => {
              const person = profileById.get(vendor.user_id);
              return (
                <li key={vendor.id}>
                  {vendor.business_name} · {person?.email ?? "—"}
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
      <section className="mt-8 grid gap-3">
        <h2 className="text-lg font-semibold tracking-tight">Avis signalés</h2>
        <p className="text-sm leading-6 text-muted">
          Un avis signalé reste visible tant qu&apos;un administrateur ne le retire pas. Le prestataire ne peut plus le masquer.
        </p>
        {flaggedReviews.length === 0 ? <p className="text-sm text-muted">Aucun avis en attente de décision.</p> : null}
        {flaggedReviews.map((review) => (
          <Card key={review.id}>
            <p className="text-sm text-gold-deep">{review.rating}/5 · {formatLongDate(review.created_at)}</p>
            {review.body ? <p className="mt-2 text-sm leading-6">{review.body}</p> : null}
            <p className="mt-2 text-sm text-muted">Motif : {reviewFlagLabel(review.flag_reason)}</p>
            {review.flag_comment ? <p className="mt-1 text-sm leading-6">{review.flag_comment}</p> : null}
            <DecideReviewForm reviewId={review.id} />
          </Card>
        ))}
      </section>
      <div className="mt-8 overflow-x-auto rounded-3xl border border-line bg-paper">
        <table className="w-full min-w-[40rem] text-left text-sm">
          <thead className="text-muted">
            <tr>
              <th className="px-4 py-3 font-medium">Activité</th>
              <th className="px-4 py-3 font-medium">E-mail</th>
              <th className="px-4 py-3 font-medium">Métier</th>
              <th className="px-4 py-3 font-medium">Mariages / an</th>
              <th className="px-4 py-3 font-medium">Accès</th>
            </tr>
          </thead>
          <tbody>
            {(vendors ?? []).map((vendor) => {
              const bill = billByVendor.get(vendor.id);
              const person = profileById.get(vendor.user_id);
              const access = vendorAccess({
                role: "vendor",
                isAdmin: false,
                status: bill?.status ?? null,
                trialEndsAt: bill?.trial_ends_at ?? null,
                testerUntil: bill?.tester_until ?? null,
                trialStartedAt: bill?.trial_started_at ?? null,
              });
              return (
                <tr key={vendor.id} className="border-t border-line">
                  <td className="px-4 py-3">
                    <p className="font-medium">{vendor.business_name}</p>
                    <p className="text-muted">{vendor.city}</p>
                  </td>
                  <td className="px-4 py-3">{person?.email}</td>
                  <td className="px-4 py-3">{categoryLabel(vendor.category as VendorCategory)}</td>
                  <td className="px-4 py-3">{vendor.weddings_per_year || "—"}</td>
                  <td className="px-4 py-3">{accessLabel(access.reason, access.daysLeft, bill?.tester_until ?? null, Boolean(bill?.comped))}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <section className="mt-8">
        <h2 className="text-lg font-semibold tracking-tight">Inscriptions récentes</h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          Chaque nouveau compte apparaît ici et dans la cloche. Inviter ouvre le formulaire avec l&apos;e-mail déjà rempli.
        </p>
        <div className="mt-4 overflow-x-auto rounded-3xl border border-line bg-paper">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <thead className="text-muted">
              <tr>
                <th className="px-4 py-3 font-medium">E-mail</th>
                <th className="px-4 py-3 font-medium">Rôle</th>
                <th className="px-4 py-3 font-medium">Métier</th>
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 font-medium">Formule</th>
                <th className="px-4 py-3 font-medium" />
              </tr>
            </thead>
            <tbody>
              {recent.length === 0 ? (
                <tr>
                  <td className="px-4 py-3 text-muted" colSpan={6}>
                    Aucune inscription.
                  </td>
                </tr>
              ) : null}
              {recent.map((person) => {
                const vendor = vendorByUser.get(person.id);
                const bill = vendor ? billByVendor.get(vendor.id) : null;
                const plan = bill?.plan && isVendorPlan(bill.plan) ? effectiveVendorPlan(bill.plan) : null;
                const trade = vendor?.category ?? "";
                const href = `/admin?email=${encodeURIComponent(person.email)}${trade ? `&trade=${encodeURIComponent(trade)}` : ""}${plan ? `&plan=${plan}` : ""}#inviter`;
                return (
                  <tr key={person.id} className="border-t border-line">
                    <td className="px-4 py-3">{person.email}</td>
                    <td className="px-4 py-3">{person.role === "vendor" ? "Prestataire" : "Mariés"}</td>
                    <td className="px-4 py-3">{vendor ? categoryLabel(vendor.category as VendorCategory) : "—"}</td>
                    <td className="px-4 py-3">{new Date(person.created_at).toLocaleDateString("fr-FR")}</td>
                    <td className="px-4 py-3">{plan ? planLabel(plan, Boolean(bill?.comped)) : "—"}</td>
                    <td className="px-4 py-3 text-right">
                      <ButtonLink href={href} variant="secondary">
                        Inviter
                      </ButtonLink>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
      {switchOffers.length > 0 ? (
        <section className="mt-8">
          <h2 className="text-xl font-semibold">Offres 3 mois à valider</h2>
          <ul className="mt-4 grid gap-3">
            {switchOffers.map((offer) => (
              <li key={offer.id} className="rounded-2xl border border-line bg-paper p-4 text-sm">
                <p>
                  SIREN {offer.siren} · {offer.plan}
                </p>
                <p className="mt-2 text-muted">{offer.proof_note}</p>
                <div className="mt-3 flex gap-2">
                  <form action={decideSwitchOffer}>
                    <input type="hidden" name="id" value={offer.id} />
                    <input type="hidden" name="decision" value="approved" />
                    <button type="submit" className="rounded-full border border-line px-3 py-1">
                      Valider
                    </button>
                  </form>
                  <form action={decideSwitchOffer}>
                    <input type="hidden" name="id" value={offer.id} />
                    <input type="hidden" name="decision" value="rejected" />
                    <button type="submit" className="rounded-full border border-line px-3 py-1">
                      Refuser
                    </button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <TesterOfferBoard
        prefill={{ email: query.email, trade: query.trade, plan: query.plan }}
        grants={(grants ?? []).flatMap((grant): TesterGrantRow[] =>
          isVendorPlan(grant.plan) ? [{ ...grant, plan: grant.plan, pending: pendingGrants.has(grant.id) }] : [],
        )}
      />
    </div>
  );
}

function accessLabel(reason: string, daysLeft: number | null, testerUntil: string | null, comped: boolean): string {
  if (comped) return "Accès offert";
  if (reason === "trial" && daysLeft !== null) return `Essai · ${daysLeft} j`;
  if (reason === "active") return "Abonné";
  if (reason === "tester") return testerUntil ? "Testeur" : "Test ouvert";
  return "Essai terminé";
}
