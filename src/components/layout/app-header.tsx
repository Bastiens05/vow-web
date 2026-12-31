import Link from "next/link";
import { RinglinkWordmark } from "@/components/brand/ringlink-wordmark";
import { AppHeaderGate, HeaderBack } from "@/components/layout/back-nav";
import { DesktopSignOut } from "@/components/layout/desktop-sign-out";

export function AppHeader({ alerts = null }: { alerts?: React.ReactNode }) {
  return (
    <AppHeaderGate>
      <header className="rl-app-header">
        <div className="rl-app-header-start">
          <HeaderBack />
          <Link href="/espace" className="rl-app-header-logo" aria-label="RINGLINK">
            <RinglinkWordmark />
          </Link>
        </div>
        <div className="rl-app-header-actions">
          {alerts}
          <DesktopSignOut />
        </div>
      </header>
    </AppHeaderGate>
  );
}
