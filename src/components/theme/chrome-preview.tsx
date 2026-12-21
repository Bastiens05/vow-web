import { Bell, Lock } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { AccountMenu } from "@/components/layout/account-menu";

export function ChromePreview({
  studio,
  section,
}: {
  studio: string;
  section: string;
}) {
  return (
    <>
      <header data-vow-appbar="" className="sticky top-0 z-[60] border-b border-line bg-ivory text-ink">
        <div className="mx-auto flex h-14 max-w-[1200px] items-center gap-3 px-4 md:h-16 md:px-6">
          <span className="md:hidden text-sm font-medium">‹ Accueil</span>
          <span className="hidden md:inline-flex">
            <Logo />
          </span>
          <span className="hidden truncate text-sm font-medium md:inline">{studio}</span>
          <div className="ml-auto flex items-center gap-0.5">
            <ThemeToggle />
            <AccountMenu role="vendor" name={studio} />
            <span className="inline-flex h-10 w-10 items-center justify-center" aria-hidden>
              <Lock className="h-5 w-5" strokeWidth={1.75} />
            </span>
            <span className="inline-flex h-10 w-10 items-center justify-center" aria-hidden>
              <Bell className="h-5 w-5" strokeWidth={1.75} />
            </span>
          </div>
        </div>
      </header>
      <header data-vow-subbar="" className="sticky top-14 z-30 border-b border-line bg-ivory text-ink md:top-16">
        <div className="mx-auto flex min-h-12 max-w-[1200px] items-center px-4 md:px-6">
          <p className="text-sm font-medium">Couple / Accueil · {section}</p>
        </div>
      </header>
    </>
  );
}
