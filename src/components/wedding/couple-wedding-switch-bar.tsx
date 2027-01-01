import { headers } from "next/headers";
import { CoupleWeddingSwitcher } from "@/components/wedding/couple-wedding-switcher";
import { isPublicPath } from "@/lib/domain/chrome";
import { coupleWeddingChoices, resolveCoupleWedding } from "@/server/couple-wedding";
import { listMyWeddings } from "@/server/data";
import { getSession } from "@/server/session";

export async function CoupleWeddingSwitchBar() {
  const session = await getSession();
  if (!session || session.profile.role !== "couple") return null;
  const path = (await headers()).get("x-vow-path") ?? "";
  if (isPublicPath(path) || path.startsWith("/admin")) return null;
  const weddings = await listMyWeddings(session.userId);
  const choices = coupleWeddingChoices(weddings);
  if (choices.length < 2) return null;
  const match = /^\/mariage\/([^/]+)/.exec(path);
  const opened = match ? choices.find((wedding) => wedding.id === match[1]) : null;
  const current = opened ?? (await resolveCoupleWedding(weddings, session.userId));
  if (!current) return null;
  return <CoupleWeddingSwitcher weddingId={current.id} weddings={choices} />;
}
