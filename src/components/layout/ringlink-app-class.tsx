"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

export function RinglinkAppClass() {
  const path = usePathname() ?? "";

  useEffect(() => {
    const enabled = path !== "/";
    document.documentElement.classList.toggle("rl-app", enabled);
    document.body.classList.toggle("rl-app", enabled);
  }, [path]);

  return null;
}
