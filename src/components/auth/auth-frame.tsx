import type { ReactNode } from "react";
import Link from "next/link";
import { RingsMark } from "@/components/brand/logo";

export function AuthDesktopFrame({ children, showLogin = false }: { children: ReactNode; showLogin?: boolean }) {
  return (
    <div className="auth-stage">
      <div className="auth-stage-photo" aria-hidden="true" />
      <div className="auth-stage-fade" aria-hidden="true" />
      {showLogin ? (
        <Link href="/connexion" className="auth-stage-login">
          Se connecter
        </Link>
      ) : null}
      <div className="auth-stage-inner">
        <p className="auth-stage-brand">
          <RingsMark className="auth-stage-rings" />
          <span>RINGLINK</span>
        </p>
        <div className="auth-stage-card">{children}</div>
      </div>
    </div>
  );
}
