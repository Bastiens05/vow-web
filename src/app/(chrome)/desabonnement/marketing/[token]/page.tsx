import { createClient } from "@/lib/supabase/server";

export default async function MarketingUnsubscribePage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ vendor?: string }>;
}) {
  const { token } = await params;
  const query = await searchParams;
  const vendorId = query.vendor && /^[0-9a-f-]{36}$/i.test(query.vendor) ? query.vendor : null;
  const supabase = await createClient();
  const { data } = await supabase.rpc("unsubscribe_marketing", { p_token: token, p_vendor_id: vendorId });
  return (
    <div className="mx-auto flex min-h-[70dvh] w-full max-w-md flex-col justify-center px-5 py-16">
      <p className="text-sm font-semibold tracking-[0.28em]">RINGLINK</p>
      <h1 className="mt-6 text-4xl font-semibold tracking-tight">E-mails marketing</h1>
      <p className="mt-3 text-base leading-7 text-muted">
        {data
          ? "C'est noté. Les e-mails marketing ne vous seront plus envoyés. Les messages liés à votre mariage restent envoyés."
          : "Ce lien ne correspond à aucun compte. Les e-mails marketing n'ont pas changé."}
      </p>
    </div>
  );
}
