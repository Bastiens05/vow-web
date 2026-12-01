import type { ReactNode } from "react";
import { Logo } from "@/components/brand/logo";

export function AuthDesktopFrame({ children }: { children: ReactNode }) {
  return (
    <div className="bg-ivory">
      <div className="mx-auto hidden w-full max-w-md px-5 pt-8 lg:block">
        <Logo />
      </div>
      {children}
    </div>
  );
}
