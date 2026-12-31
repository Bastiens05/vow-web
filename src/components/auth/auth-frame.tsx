import type { ReactNode } from "react";
import { HeroPhoto } from "@/components/brand/hero-photo";
import { Logo } from "@/components/brand/logo";

export function AuthDesktopFrame({ children }: { children: ReactNode }) {
  return (
    <div className="auth-shell">
      <aside className="auth-aside">
        <HeroPhoto
          src="/hero/venue-golden.jpg"
          position="center 42%"
          positionFromLg="80% 40%"
          sizes="100vw"
          quality={85}
          veil="auth"
          priority
        />
        <Logo variant="white" className="relative z-10" />
        <div className="relative z-10">
          <p className="max-w-sm font-serif text-4xl font-normal text-ink">Le mariage, dans un seul espace.</p>
          <p className="mt-4 max-w-sm text-base leading-7 text-ink">
            Prestataires et couples, du premier message jusqu&apos;au jour J.
          </p>
        </div>
        <p className="relative z-10 text-sm text-ink">Imaginé près de Bordeaux.</p>
      </aside>
      {children}
    </div>
  );
}
