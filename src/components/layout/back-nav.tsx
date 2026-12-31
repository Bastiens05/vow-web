"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { SpaceBackButton } from "@/components/layout/space-back-button";
import { backTarget, isPublicPath, needsSpaceBack } from "@/lib/domain/chrome";

type BackNavValue = {
  role: "vendor" | "couple" | null;
  actingAsCouple: boolean;
  setActingAsCouple: (value: boolean) => void;
};

const BackNavContext = createContext<BackNavValue>({
  role: null,
  actingAsCouple: false,
  setActingAsCouple: () => undefined,
});

export function BackNavProvider({
  role,
  children,
}: {
  role: "vendor" | "couple" | null;
  children: ReactNode;
}) {
  const [actingAsCouple, setActingAsCouple] = useState(false);
  const value = useMemo(() => ({ role, actingAsCouple, setActingAsCouple }), [role, actingAsCouple]);
  return <BackNavContext.Provider value={value}>{children}</BackNavContext.Provider>;
}

export function WeddingNavRole({ actingAsCouple }: { actingAsCouple: boolean }) {
  const { setActingAsCouple } = useContext(BackNavContext);
  useEffect(() => {
    setActingAsCouple(actingAsCouple);
    return () => setActingAsCouple(false);
  }, [actingAsCouple, setActingAsCouple]);
  return null;
}

export function HeaderBack() {
  const pathname = usePathname() ?? "";
  const { role, actingAsCouple } = useContext(BackNavContext);
  const parent = backTarget(pathname, role, actingAsCouple || role === "couple");
  if (!parent || !needsSpaceBack(pathname) || isPublicPath(pathname)) return null;
  return (
    <span className="rl-app-header-back">
      <SpaceBackButton href={parent.href} />
    </span>
  );
}

export function AppHeaderGate({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "";
  if (isPublicPath(pathname)) return null;
  return children;
}
