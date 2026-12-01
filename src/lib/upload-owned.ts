import { messageFromError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/client";

/** Uploads as the signed-in owner and deletes the object if the write is abandoned. */
export async function uploadOwnedFile(
  bucket: string,
  path: string,
  file: File,
  alive: () => boolean,
): Promise<{ error: string | null }> {
  const supabase = createClient();
  const uploaded = await supabase.storage.from(bucket).upload(path, file, {
    contentType: file.type || "application/octet-stream",
    upsert: false,
  });
  if (uploaded.error || !alive()) {
    await supabase.storage.from(bucket).remove([path]);
    return { error: uploaded.error ? messageFromError(uploaded.error) : null };
  }
  return { error: null };
}

export async function removeOwnedFile(bucket: string, path: string) {
  const supabase = createClient();
  await supabase.storage.from(bucket).remove([path]);
}
