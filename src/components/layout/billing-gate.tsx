import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { subscriptionGate, vendorAccess } from "@/lib/domain/billing";
import { getSession } from "@/server/session";

export async function BillingGate({ children }: { children: React.ReactNode }) {
  const path = (await headers()).get("x-vow-path") ?? "";
  const session = await getSession();
  if (!session || session.profile.role !== "vendor") return children;

  const access = vendorAccess({
    role: "vendor",
    isAdmin: session.isAdmin,
    status: session.billing?.status ?? null,
    trialEndsAt: session.billing?.trial_ends_at ?? null,
    testerUntil: session.billing?.tester_until ?? null,
  });

  if (!access.allowed && subscriptionGate(path)) redirect("/abonnement");

  const notice =
    access.reason === "trial" && access.daysLeft !== null && path !== "/abonnement" ? (
      <p className="hidden border-b border-line bg-[#f7f3ec] px-5 py-1.5 text-center text-[11px] leading-4 text-muted md:block">
        Essai · {access.daysLeft} j
        <Link href="/abonnement" className="ml-2 inline-flex items-center rounded-full bg-ink px-2.5 py-0.5 text-[11px] leading-4 text-ivory no-underline">
          Offre
        </Link>
      </p>
    ) : null;

  return (
    <>
      {notice}
      {children}
    </>
  );
}
