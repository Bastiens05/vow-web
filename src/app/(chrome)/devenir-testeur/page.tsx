import type { Metadata } from "next";
import { TesterApplicationForm } from "@/components/marketing/tester-application-form";
import { testerApplicationsClosed, testerPlacesRemaining } from "@/lib/domain/beta-testers";
import { hasPublicSupabaseEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Devenir testeur" };

export default async function BecomeTesterPage() {
  let remaining = 20;
  if (hasPublicSupabaseEnv()) {
    const supabase = await createClient();
    try {
      const rpc = (await supabase.rpc("tester_places_remaining" as never)) as { data: number | null; error: unknown };
      if (typeof rpc.data === "number") remaining = rpc.data;
    } catch {
      remaining = 20;
    }
  }
  const closed = testerApplicationsClosed(20 - remaining) || remaining <= 0;
  return (
    <div className="mx-auto w-full max-w-xl px-5 py-12" style={{ fontFamily: "var(--font-jost), Jost, sans-serif" }}>
      <p className="text-xs font-medium tracking-[0.22em] text-muted">RINGLINK</p>
      <h1 className="mt-3 text-4xl font-light tracking-tight">Devenir testeur</h1>
      <p className="mt-4 text-sm leading-6 text-muted">
        {closed ? "Liste d'attente" : `${testerPlacesRemaining(20 - remaining)} places restantes sur 20.`}
      </p>
      <div className="mt-8 rounded-3xl border border-line bg-paper p-5">
        <TesterApplicationForm closed={closed} />
      </div>
    </div>
  );
}
