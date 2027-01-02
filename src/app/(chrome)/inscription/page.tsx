import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthFlow } from "@/components/auth/auth-flow";
import { VendorSignupImmersive } from "@/components/auth/vendor-signup-immersive";
import { isVendorCategory } from "@/lib/domain/categories";
import { isVendorPlan } from "@/lib/domain/plans";
import { safeNextPath } from "@/lib/domain/paths";
import { hasPublicSupabaseEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { loadFoundersOffer } from "@/server/founders";
import { stripeEnabled } from "@/server/stripe";

export const metadata: Metadata = { title: "Inscription" };

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; email?: string; role?: string; plan?: string; formule?: string; invite?: string; parrain?: string; testeur?: string }>;
}) {
  const params = await searchParams;
  const nextPath = safeNextPath(params.next, "");
  const invite = await readInvite(params.invite);
  const tester = await readTesterInvite(params.testeur);
  const testerOk = tester?.reason === "ok";
  const lockedRole = params.role === "vendor" || params.role === "couple" ? params.role : invite || tester ? "vendor" : undefined;
  if (params.role === "login") redirect(`/connexion?next=${encodeURIComponent(nextPath || "/espace")}`);
  const fullName = testerOk ? tester?.display_name ?? "" : [invite?.first_name, invite?.last_name].filter(Boolean).join(" ").trim();
  const trade = testerOk ? tester?.trade : invite?.trade;
  const category = trade && isVendorCategory(trade) ? trade : undefined;
  const requestedPlan = params.plan ?? params.formule;
  const founders = await loadFoundersOffer();
  if (lockedRole === "vendor" || params.role === "vendor") {
    return (
      <VendorSignupImmersive
        foundersOpen={stripeEnabled() && Boolean(founders?.open)}
        nextPath={nextPath}
        initialEmail={(testerOk ? tester?.email : invite?.email) ?? params.email ?? ""}
        initialCategory={category}
        initialPlan={testerOk ? "studio" : requestedPlan && isVendorPlan(requestedPlan) ? requestedPlan : invite?.plan && isVendorPlan(invite.plan) ? invite.plan : undefined}
        initialReferral={params.parrain}
        inviteToken={params.invite}
        initialFullName={fullName || undefined}
        testerToken={testerOk ? params.testeur : undefined}
        testerLifetime={Boolean(testerOk && tester?.lifetime_studio)}
        testerInviteError={params.testeur && !testerOk ? tester?.reason ?? "invalid" : undefined}
      />
    );
  }
  return (
    <AuthFlow
      mode="signup"
      nextPath={nextPath}
      initialEmail={(testerOk ? tester?.email : invite?.email) ?? params.email ?? ""}
      lockedRole={lockedRole}
      inviteToken={params.invite}
      testerToken={testerOk ? params.testeur : undefined}
      testerLifetime={Boolean(testerOk && tester?.lifetime_studio)}
      testerInviteError={params.testeur && !testerOk ? tester?.reason ?? "invalid" : undefined}
      initialCategory={category}
      initialFullName={fullName || undefined}
      initialPlan={testerOk ? "studio" : requestedPlan && isVendorPlan(requestedPlan) ? requestedPlan : invite?.plan && isVendorPlan(invite.plan) ? invite.plan : undefined}
      initialReferral={params.parrain}
    />
  );
}

async function readInvite(token: string | undefined) {
  if (!token || !hasPublicSupabaseEnv()) return null;
  const supabase = await createClient();
  const { data } = await supabase.rpc("lookup_tester_invite", { p_token: token });
  return data?.[0] ?? null;
}

async function readTesterInvite(token: string | undefined) {
  if (!token || !hasPublicSupabaseEnv()) return null;
  const supabase = await createClient();
  const { data } = await supabase.rpc("lookup_beta_tester_invite" as never, { p_token: token } as never);
  const row = Array.isArray(data) ? data[0] : data;
  return (row ?? { reason: "invalid" }) as {
    display_name: string;
    email: string | null;
    trade: string;
    reason: string;
    lifetime_studio: boolean;
  };
}
