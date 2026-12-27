import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Mentions légales" };

export default function LegalNoticePage() {
  return (
    <article className="mx-auto max-w-lg px-5 py-12">
      <h1 className="text-4xl font-semibold tracking-tight">Mentions légales</h1>
      <p className="mt-4 text-base leading-7 text-muted">
        Ce texte est un emplacement. Les mentions légales définitives seront publiées avant l&apos;ouverture au public.
      </p>
      <p className="mt-8 text-sm">
        <Link href="/connexion" className="underline">
          Retour
        </Link>
      </p>
    </article>
  );
}
