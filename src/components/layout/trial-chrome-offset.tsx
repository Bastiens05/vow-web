"use client";

import { useEffect } from "react";
import { trialNotifyOffset } from "@/lib/domain/trial-chrome";

export function TrialChromeOffset() {
  useEffect(() => {
    const root = document.documentElement;
    const banner = document.querySelector(".rl-trial");
    function apply() {
      const height = banner instanceof HTMLElement ? banner.getBoundingClientRect().height : 0;
      root.style.setProperty("--rl-trial-offset", `${trialNotifyOffset(height)}px`);
    }
    apply();
    if (!(banner instanceof HTMLElement)) {
      root.style.setProperty("--rl-trial-offset", "0px");
      return () => {
        root.style.removeProperty("--rl-trial-offset");
      };
    }
    const observer = new ResizeObserver(apply);
    observer.observe(banner);
    window.addEventListener("resize", apply);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", apply);
      root.style.removeProperty("--rl-trial-offset");
    };
  }, []);
  return null;
}
