"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { COUPLE_WEDDING_COOKIE } from "@/lib/domain/access";

function rememberWedding(weddingId: string) {
  document.cookie = `${COUPLE_WEDDING_COOKIE}=${weddingId}; Path=/; Max-Age=31536000; SameSite=Lax`;
}

export function CoupleWeddingSwitcher({
  weddingId,
  weddings,
}: {
  weddingId: string;
  weddings: { id: string; title: string; date: string | null }[];
}) {
  const router = useRouter();
  const path = usePathname() ?? "/espace";
  useEffect(() => {
    rememberWedding(weddingId);
  }, [weddingId]);
  if (weddings.length < 2) return null;

  function choose(nextId: string) {
    rememberWedding(nextId);
    const nextPath = path.startsWith("/mariage/") ? path.replace(/^\/mariage\/[^/]+/, `/mariage/${nextId}`) : "/espace";
    router.push(nextPath);
    router.refresh();
  }

  return (
    <label className="mx-auto mb-3 flex w-full max-w-xl flex-col gap-1 px-1 text-sm">
      <span className="text-muted">Mariage affiché</span>
      <select
        className="min-h-11 rounded-2xl border border-line bg-ivory px-3"
        value={weddingId}
        aria-label="Choisir le mariage"
        onChange={(event) => choose(event.target.value)}
      >
        {weddings.map((wedding) => (
          <option key={wedding.id} value={wedding.id}>
            {wedding.title} · {wedding.date}
          </option>
        ))}
      </select>
    </label>
  );
}
