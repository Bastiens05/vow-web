import type { ReactNode } from "react";
import { RinglinkWordmark } from "@/components/brand/ringlink-wordmark";

export function RinglinkAuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="rl-login rl-auth">
      <div className="rl-login-card rl-auth-card">
        <RinglinkWordmark className="rl-login-logo" />
        {children}
      </div>
    </div>
  );
}
