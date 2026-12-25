import { Card } from "@/components/ui/card";
import { vaultFreshness, vendorVaultCategoryLabel } from "@/lib/domain/vendor-vault";
import { createClient } from "@/lib/supabase/server";

export async function SharedVault({
  weddingId,
  vendorUserId,
  today,
}: {
  weddingId: string;
  vendorUserId: string;
  today: string;
}) {
  const supabase = await createClient();
  const shared = await supabase.rpc("shared_vault_files", { p_wedding: weddingId, p_vendor_user: vendorUserId });
  const files = shared.error ? await sharedFromProfile(supabase, weddingId, vendorUserId) : shared.data ?? [];
  if (files.length === 0) return null;
  return (
    <div className="mt-4 border-t border-line pt-4">
      <h4 className="text-sm font-medium">Partagé depuis le coffre-fort</h4>
      <VaultFileList files={files} today={today} />
    </div>
  );
}

/** Files another vendor shared with this person on this wedding. Couple shares stay on the couple side. */
export async function ReceivedVault({
  weddingId,
  userId,
  today,
}: {
  weddingId: string;
  userId: string;
  today: string;
}) {
  const supabase = await createClient();
  const [{ data: shares }, { data: membership }] = await Promise.all([
    supabase.from("vendor_vault_shares").select("file_id, recipient_user_id").eq("wedding_id", weddingId),
    supabase.from("wedding_members").select("member_role").eq("wedding_id", weddingId).eq("user_id", userId).maybeSingle(),
  ]);
  const couple = membership?.member_role === "couple";
  const visible = (shares ?? []).filter((row) => row.recipient_user_id === userId || (couple && row.recipient_user_id === null));
  const ids = [...new Set(visible.map((row) => row.file_id))];
  if (ids.length === 0) return null;
  const { data } = await supabase
    .from("vendor_vault_files")
    .select("id, title, category, file_name, expires_on, alert_days")
    .in("id", ids);
  const files = data ?? [];
  if (files.length === 0) return null;
  return (
    <Card>
      <h3 className="text-lg font-semibold tracking-tight">Partagé depuis le coffre-fort</h3>
      <VaultFileList files={files} today={today} />
    </Card>
  );
}

function VaultFileList({ files, today }: { files: SharedFile[]; today: string }) {
  return (
    <ul className="mt-3 divide-y divide-line">
      {files.map((file) => {
        const freshness = vaultFreshness(file.expires_on ?? null, file.alert_days ?? 30, today);
        return (
          <li key={file.id} className="flex items-start justify-between gap-3 py-3 text-sm">
            <div>
              <p className="font-medium">{file.title}</p>
              <p className="mt-1 text-xs text-muted">
                {vendorVaultCategoryLabel(file.category)} · {file.file_name}
                {freshness === "expired" ? " · expiré" : ""}
              </p>
            </div>
            <span className="flex shrink-0 gap-3">
              <a className="inline-flex min-h-11 items-center text-sm underline" href={`/api/vault/${file.id}`}>
                Ouvrir
              </a>
              <a className="inline-flex min-h-11 items-center text-sm underline" href={`/api/vault/${file.id}?download=1`}>
                Télécharger
              </a>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

type SharedFile = {
  id: string;
  title: string;
  file_name: string;
  category: string;
  expires_on: string | null;
  alert_days: number;
};

async function sharedFromProfile(
  supabase: Awaited<ReturnType<typeof createClient>>,
  weddingId: string,
  vendorUserId: string,
): Promise<SharedFile[]> {
  const { data: profile } = await supabase.from("vendor_profiles").select("id").eq("user_id", vendorUserId).maybeSingle();
  if (!profile) return [];
  const { data: shares } = await supabase.from("vendor_vault_shares").select("file_id").eq("wedding_id", weddingId);
  const ids = [...new Set((shares ?? []).map((row) => row.file_id))];
  if (ids.length === 0) return [];
  const { data: files } = await supabase
    .from("vendor_vault_files")
    .select("id, title, category, file_name, expires_on, alert_days")
    .eq("vendor_id", profile.id)
    .in("id", ids);
  return files ?? [];
}
