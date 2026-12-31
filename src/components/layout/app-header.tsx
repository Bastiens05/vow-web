import Link from "next/link";
import { headers } from "next/headers";
import { RinglinkWordmark } from "@/components/brand/ringlink-wordmark";
import { DesktopSignOut } from "@/components/layout/desktop-sign-out";
import { SpaceBackButton } from "@/components/layout/space-back-button";
import { needsSpaceBack } from "@/lib/domain/chrome";

export async function AppHeader({ alerts = null }: { alerts?: React.ReactNode }) {
  const path = (await headers()).get("x-vow-path") ?? "";
  const showBack = needsSpaceBack(path);
  return (
    <header className="rl-app-header">
      <div className="rl-app-header-start">
        {showBack ? (
          <span className="rl-app-header-back">
            <SpaceBackButton />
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
