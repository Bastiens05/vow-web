import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { VendorGuide } from "@/components/onboarding/guide";
import { factsFromVendor, GUIDE_COOKIE, initialGuideStep, isGuideScreen } from "@/lib/domain/onboarding";
import { getSession } from "@/server/session";

export default async function WelcomePage({ searchParams }: { searchParams: Promise<{ etape?: string }> }) {
  const session = await getSession();
  if (!session) redirect("/connexion");
  if (session.profile.role !== "vendor") redirect("/espace");
  const params = await searchParams;
  const cookie = (await cookies()).get(GUIDE_COOKIE)?.value ?? null;
  const facts = factsFromVendor(session.vendor, 0);
  const requested = isGuideScreen(params.etape) ? params.etape : null;
  const step = initialGuideStep(cookie, requested, facts);
  const cents = session.vendor?.starting_price_cents;
  return (
    <VendorGuide
      initial={step}
      category={session.vendor?.category ?? ""}
      businessName={session.vendor?.business_name ?? ""}
      city={session.vendor?.city ?? ""}
      zone={session.vendor?.zone ?? ""}
      price={cents === null || cents === undefined ? "" : String(cents / 100)}
      email={session.vendor?.contact_email ?? ""}
      phone={session.vendor?.contact_phone ?? ""}
      website={session.vendor?.website ?? ""}
      instagram={session.vendor?.instagram ?? ""}
      slug={session.vendor?.slug ?? ""}
    />
  );
}
