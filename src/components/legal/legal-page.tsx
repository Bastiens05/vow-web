import Link from "next/link";
import type { ReactNode } from "react";
import { RinglinkLogo } from "@/components/ringlink/logo";
import "@/app/ringlink/ringlink.css";

export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-[#0B0B0C] text-[#F7F5F0]">
      <header className="flex h-16 items-center px-5">
        <Link href="/ringlink" aria-label="Ringlink" className="text-[#F7F5F0]">
          <RinglinkLogo />
        </Link>
      </header>
      <article className="mx-auto max-w-2xl px-5 py-12 text-base leading-7">
        <h1 className="text-4xl font-semibold tracking-tight">{title}</h1>
        <div className="mt-8 space-y-4">{children}</div>
        <p className="mt-10 text-sm">
          <Link href="/cgu" className="underline">CGU</Link>
          {" · "}
          <Link href="/confidentialite" className="underline">Confidentialité</Link>
          {" · "}
          <Link href="/mentions-legales" className="underline">Mentions légales</Link>
        </p>
      </article>
    </div>
  );
}
