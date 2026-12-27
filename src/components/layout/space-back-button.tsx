"use client";

import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";

function readNavigation(): { canGoBack: boolean } | null {
  if (!("navigation" in window)) return null;
  const navigation = window.navigation;
  if (!navigation || typeof navigation !== "object" || !("canGoBack" in navigation)) return null;
  return { canGoBack: Boolean(navigation.canGoBack) };
}

export function SpaceBackButton() {
  const router = useRouter();
  return (
    <button
      type="button"
      className="rl-space-back"
      aria-label="Retour"
      onClick={() => {
        const navigation = readNavigation();
        if (navigation?.canGoBack) {
          router.back();
          return;
        }
        const sameOrigin = document.referrer.startsWith(window.location.origin);
        if (!navigation && sameOrigin && window.history.length > 1) {
          router.back();
          return;
        }
        router.push("/espace");
      }}
    >
      <ArrowLeft strokeWidth={1.5} aria-hidden />
    </button>
  );
}
