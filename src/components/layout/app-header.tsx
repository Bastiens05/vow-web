import Link from "next/link";
import { headers } from "next/headers";
import { RinglinkWordmark } from "@/components/brand/ringlink-wordmark";
import { DesktopSignOut } from "@/components/layout/desktop-sign-out";
import { SpaceBackButton } from "@/components/layout/space-back-button";
import { backTarget, needsSpaceBack } from "@/lib/domain/chrome";
import { getWeddingSpace } from "@/server/data";
import { getSession } from "@/server/session";

export async function AppHeader({ alerts = null }: { alerts?: React.ReactNode }) {
  const path = (await headers()).get("x-vow-path") ?? "";
  const session = await getSession();
  const weddingId = /^\/mariage\/([^/]+)/.exec(path)?.[1] ?? null;
  let actingAsCouple = false;
  if (weddingId && session?.profile.role === "vendor") {
    const space = await getWeddingSpace(weddingId);
    actingAsCouple = space.actingAsCouple;
  }
  const parent = backTarget(path, session?.profile.role ?? null, actingAsCouple);
  const showBack = Boolean(parent) && needsSpaceBack(path);
  return (
    <header className="rl-app-header">
      <div className="rl-app-header-start">
        {showBack && parent ? (
          <span className="rl-app-header-back">
            <SpaceBackButton href={parent.href} />
          </span>
        ) : null}
        <Link href="/espace" className="rl-app-header-logo" aria-label="RINGLINK">
          <RinglinkWordmark />
        </Link>
      </div>
      <div className="rl-app-header-actions">
        {alerts}
        <DesktopSignOut />
      </div>
    </header>
  );
}
