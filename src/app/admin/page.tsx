import type { Metadata } from "next";
import { AdminNoticeBell } from "@/components/admin/admin-notice-bell";
import { AccountNav } from "@/components/layout/account-nav";
import { redirect } from "next/navigation";
import { TesterOfferBoard, type TesterGrantRow } from "@/components/admin/tester-offer-board";
import { ButtonLink } from "@/components/ui/button";
import { categoryLabel } from "@/lib/domain/categories";
import type { VendorCategory } from "@/lib/domain/categories";
import { vendorAccess } from "@/lib/domain/billing";
import { isComplimentaryVendor } from "@/server/complimentary";
import { effectiveVendorPlan, isVendorPlan, planLabel } from "@/lib/domain/plans";
import { createClient } from "@/lib/supabase/server";
import { requireSession } from "@/server/session";
import { requestSiteUrl } from "@/server/site-url";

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
  const [{ data: vendors }, { data: bills }, { data: profiles }, { data: grants }, { data: notices }, { data: signups }] = await Promise.all([
    supabase.from("vendor_profiles").select("id, business_name, category, city, user_id, weddings_per_year").order("business_name"),
    supabase.from("vendor_billing").select("vendor_id, status, trial_ends_at, tester_until, plan, comped"),
    supabase.from("profiles").select("id, email, full_name, role, created_at").order("created_at", { ascending: false }),
    supabase.from("tester_grants").select("id, email, first_name, last_name, trade, plan, free_until, discount_percent, grant_type, status, token, created_at").order("created_at", { ascending: false }),
    supabase.from("grant_notices").select("grant_id, activated_at"),
    supabase.from("admin_notices").select("id, body").order("created_at", { ascending: false }).limit(12),
  ]);
  const pendingGrants = new Set((notices ?? []).filter((notice) => !notice.activated_at).map((notice) => notice.grant_id));
  const billByVendor = new Map((bills ?? []).map((bill) => [bill.vendor_id, bill]));
  const profileById = new Map((profiles ?? []).map((profile) => [profile.id, profile]));
  const vendorByUser = new Map((vendors ?? []).map((vendor) => [vendor.user_id, vendor]));
  const recent = (profiles ?? []).slice(0, 12);

  return (
    <div className="mx-auto w-full max-w-5xl px-5 py-8">
      <AccountNav admin />
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-gold-deep">Administration</p>
          <h1 className="mt-2 text-4xl font-semibold tracking-tight">Prestataires</h1>
        </div>
        <AdminNoticeBell notices={signups ?? []} />
      </div>
      <p className="mt-2 text-sm text-muted">Essais, abonnements et invitations.</p>
      <ul className="mt-8 grid gap-3 md:hidden">
        {(vendors ?? []).map((vendor) => {
          const bill = billByVendor.get(vendor.id);
          const person = profileById.get(vendor.user_id);
          const access = vendorAccess({
            role: "vendor",
            isAdmin: false,
            status: bill?.status ?? null,
            trialEndsAt: bill?.trial_ends_at ?? null,
            testerUntil: bill?.tester_until ?? null,
            createdAt: person?.created_at ?? null,
            complimentary: isComplimentaryVendor(person?.email),
            comped: Boolean(bill?.comped),
          });
          return (
            <li key={vendor.id} className="rounded-3xl border border-line bg-paper p-4 text-sm">
              <p className="font-medium">{vendor.business_name}</p>
              <p className="mt-1 break-all text-muted">{person?.email}</p>
              <p className="mt-2">{categoryLabel(vendor.category as VendorCategory)} · {vendor.city}</p>
              <p className="mt-1 text-muted">Mariages / an · {vendor.weddings_per_year || "—"}</p>
              <p className="mt-1">{accessLabel(access.reason, access.daysLeft, bill?.tester_until ?? null)}</p>
            </li>
          );
        })}
      </ul>
      <div className="mt-8 hidden overflow-x-auto rounded-3xl border border-line bg-paper md:block">
        <table className="w-full text-left text-sm">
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
                createdAt: person?.created_at ?? null,
                complimentary: isComplimentaryVendor(person?.email),
                comped: Boolean(bill?.comped),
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
                  <td className="px-4 py-3">{accessLabel(access.reason, access.daysLeft, bill?.tester_until ?? null)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <section className="mt-8">
        <h2 className="text-lg font-semibold tracking-tight">Inscriptions récentes</h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          Chaque nouveau compte apparaît dans la cloche de cette page, pas dans l&apos;espace prestataire. Inviter, réservé aux prestataires, ouvre le formulaire avec l&apos;e-mail déjà rempli. La formule proposée est Gratuit, sauf si une autre est déjà en place.
        </p>
        <ul className="mt-4 grid gap-3 md:hidden">
          {recent.map((person) => {
            const vendor = vendorByUser.get(person.id);
            const bill = vendor ? billByVendor.get(vendor.id) : null;
            const plan = bill?.plan && isVendorPlan(bill.plan) ? effectiveVendorPlan(bill.plan) : null;
            const trade = vendor?.category ?? "";
            const href = `/admin?email=${encodeURIComponent(person.email)}${trade ? `&trade=${encodeURIComponent(trade)}` : ""}${plan ? `&plan=${plan}` : ""}#inviter`;
            return (
              <li key={person.id} className="rounded-3xl border border-line bg-paper p-4 text-sm">
                <p className="break-all font-medium">{person.email}</p>
                <p className="mt-1 text-muted">{person.role === "vendor" ? "Prestataire" : "Mariés"} · {vendor ? categoryLabel(vendor.category as VendorCategory) : "—"}</p>
                <p className="mt-1 text-muted">{new Date(person.created_at).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris" })} · {plan ? planLabel(plan, Boolean(bill?.comped)) : "—"}</p>
                {person.role === "vendor" ? (
                  <ButtonLink href={href} variant="secondary" className="mt-3">
                    Inviter
                  </ButtonLink>
                ) : null}
              </li>
            );
          })}
        </ul>
        <div className="mt-4 hidden overflow-x-auto rounded-3xl border border-line bg-paper md:block">
          <table className="w-full text-left text-sm">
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
                    <td className="px-4 py-3">{new Date(person.created_at).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris" })}</td>
                    <td className="px-4 py-3">{plan ? planLabel(plan, Boolean(bill?.comped)) : "—"}</td>
                    <td className="px-4 py-3 text-right">
                      {person.role === "vendor" ? (
                        <ButtonLink href={href} variant="secondary">
                          Inviter
                        </ButtonLink>
                      ) : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
      <TesterOfferBoard
        origin={await requestSiteUrl()}
        prefill={{ email: query.email, trade: query.trade, plan: query.plan }}
        grants={(grants ?? []).flatMap((grant): TesterGrantRow[] =>
          isVendorPlan(grant.plan) ? [{ ...grant, plan: grant.plan, pending: pendingGrants.has(grant.id) }] : [],
        )}
      />
    </div>
  );
}

function accessLabel(reason: string, daysLeft: number | null, testerUntil: string | null): string {
  if (reason === "trial" && daysLeft !== null) return `Essai Pro : ${daysLeft} jour${daysLeft > 1 ? "s" : ""} restant${daysLeft > 1 ? "s" : ""}`;
  if (reason === "complimentary") return "Offert à vie";
  if (reason === "active") return "Abonné";
  if (reason === "tester") return testerUntil ? "Test daté" : "Test ouvert";
  if (reason === "gratuit") return "Gratuit";
  return "Essai terminé";
}
