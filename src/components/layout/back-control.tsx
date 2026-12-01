"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export function BackControl({ fallback, label }: { fallback: string; label: string }) {
  const router = useRouter();
  function goBack() {
    const referrer = document.referrer;
    const sameOrigin = referrer.startsWith(window.location.origin);
    if (sameOrigin && window.history.length > 1) router.back();
    else router.push(fallback);
  }
  useEffect(() => {
    let startX = 0;
    let startY = 0;
    let tracking = false;
    function start(event: TouchEvent) {
      const touch = event.changedTouches[0];
      if (!touch || touch.clientX > 24) return;
      startX = touch.clientX;
      startY = touch.clientY;
      tracking = true;
    }
    function end(event: TouchEvent) {
      if (!tracking) return;
      tracking = false;
      const touch = event.changedTouches[0];
      if (!touch) return;
      const dx = touch.clientX - startX;
      const dy = Math.abs(touch.clientY - startY);
      if (dx > 72 && dy < 48) goBack();
    }
    window.addEventListener("touchstart", start, { passive: true });
    window.addEventListener("touchend", end);
    return () => {
      window.removeEventListener("touchstart", start);
      window.removeEventListener("touchend", end);
    };
  }, [fallback, router]);
  return (
    <button
      type="button"
      data-vow-back=""
      className="inline-flex min-h-11 shrink-0 items-center rounded-full px-3 text-sm font-medium transition active:scale-[0.98] hover:bg-ink/[0.04] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      onClick={goBack}
    >
      ‹ {label}
    </button>
  );
}
