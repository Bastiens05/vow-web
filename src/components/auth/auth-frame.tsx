import type { ReactNode } from "react";
import Link from "next/link";
import { RingsMark } from "@/components/brand/logo";

export function AuthDesktopFrame({ children, showLogin = false }: { children: ReactNode; showLogin?: boolean }) {
  return (
    <div className="bg-[#f6f1e8]">
      <div className="mx-auto hidden w-full max-w-5xl items-center justify-between px-8 pt-8 lg:flex">
        <RingsMark className="h-8 w-auto text-[#121417]" />
        {showLogin ? (
          <Link href="/connexion" className="inline-flex min-h-11 items-center rounded-full border border-[#121417] bg-[#F6F1E8] px-4 text-sm font-medium text-[#121417]">
            Se connecter
          </Link>
        ) : null}
      </div>
      {children}
    </div>
  );
}
