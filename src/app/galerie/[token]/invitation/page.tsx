import { Suspense } from "react";
import { GuestInviteFlow } from "@/components/wedding/guest-invite-flow";

export default async function GuestInvitePage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ etape?: string }>;
}) {
  const { token } = await params;
  const step = (await searchParams).etape ?? "qui";
  return (
    <Suspense fallback={<p>Invitation</p>}>
      <GuestInviteFlow token={token} step={step} />
    </Suspense>
  );
}
