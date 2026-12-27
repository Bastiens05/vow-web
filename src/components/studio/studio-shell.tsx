import type { ReactNode } from "react";
import { PageHeader } from "@/components/ui/page-header";

export function StudioShell({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto w-full max-w-3xl px-5 py-8">
      <PageHeader eyebrow={eyebrow} title={title} description={description} />
      <p className="mb-6 rounded-2xl border border-line bg-paper px-4 py-3 text-sm leading-6 text-muted">
        Écran de preview. Aucun modèle d&apos;IA n&apos;est choisi, aucun compte externe n&apos;est branché, et rien n&apos;est envoyé, déclaré ou payé.
      </p>
      {children}
    </div>
  );
}
