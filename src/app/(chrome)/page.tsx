import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import dynamic from "next/dynamic";

const Landing = dynamic(() => import("@/components/marketing/landing").then((mod) => mod.Landing));
import { landingFor } from "@/lib/domain/auth-routing";
import { listMyWeddings } from "@/server/data";
import { getSession } from "@/server/session";
import { loadFoundersOffer } from "@/server/founders";
import { stripeEnabled } from "@/server/stripe";

export const metadata: Metadata = {
  title: { absolute: "RINGLINK" },
  description: "L'application du mariage de demain.",
};

export default async function HomePage() {
  const session = await getSession();
  if (session) {
    const jar = await cookies();
    const raw = jar.get("vow-last-space")?.value;
    const lastSpace = raw === "vendor" || raw === "couple" ? raw : null;
    const weddings = await listMyWeddings(session.userId);
    const couple =
      weddings.find((wedding) => wedding.memberRole === "couple" && !wedding.is_demo) ??
      weddings.find((wedding) => wedding.memberRole === "couple");
    redirect(
      landingFor({
        role: session.profile.role,
        hasVendorProfile: Boolean(session.vendor),
        weddingId: couple?.id ?? null,
        hasCoupleMembership: Boolean(couple),
        lastSpace,
        nextPath: "",
        onboard: false,
      }),
    );
  }
  const founders = await loadFoundersOffer();
  return <Landing foundersRemaining={stripeEnabled() && founders?.open ? founders.remaining : 0} />;
}
