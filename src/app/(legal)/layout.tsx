import { LegalFoot } from "@/components/layout/legal-foot";
import { PublicHeader } from "@/components/layout/app-nav";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <PublicHeader accounts overlay={false} />
      {children}
      <LegalFoot />
    </>
  );
}
