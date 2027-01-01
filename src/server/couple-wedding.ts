import { cookies } from "next/headers";
import { COUPLE_WEDDING_COOKIE, coupleWeddings, preferredCoupleWedding } from "@/lib/domain/access";
import { todayIso } from "@/lib/domain/format";
import type { WeddingCard } from "@/server/data";

export async function rememberedCoupleWeddingId(): Promise<string | null> {
  const value = (await cookies()).get(COUPLE_WEDDING_COOKIE)?.value ?? "";
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value) ? value : null;
}

export async function resolveCoupleWedding(weddings: WeddingCard[], userId: string): Promise<WeddingCard | null> {
  return preferredCoupleWedding(weddings, userId, await rememberedCoupleWeddingId(), todayIso());
}

export function coupleWeddingChoices(weddings: WeddingCard[]) {
  return coupleWeddings(weddings).map((wedding) => ({
    id: wedding.id,
    title: `${wedding.partner_one_name} & ${wedding.partner_two_name}`,
    date: wedding.wedding_date,
  }));
}
