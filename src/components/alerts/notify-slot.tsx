"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { coupleHomePath, vendorHidesFloatingChrome } from "@/lib/domain/notification-panel";

export function NotifySlot({
  role,
  children,
}: {
  role: "vendor" | "couple" | null;
  children: ReactNode;
}) {
  const path = usePathname() ?? "";
  if (role === "vendor" && vendorHidesFloatingChrome(path)) return null;
  if (role === "couple" && coupleHomePath(path)) return null;
  return <div className="rl-notify-slot">{children}</div>;
}
