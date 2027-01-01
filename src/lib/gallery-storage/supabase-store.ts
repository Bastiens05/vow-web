import type { SupabaseClient } from "@supabase/supabase-js";
import type { ObjectStore } from "./object-store";

const BUCKET = "wedding-gallery";

export function createSupabaseStore(supabase: SupabaseClient): ObjectStore {
  return {
    backend: "supabase",
    async put(object) {
      const { error } = await supabase.storage.from(BUCKET).upload(object.key, object.body, {
        contentType: object.contentType,
        upsert: true,
      });
      if (error) throw new Error(error.message);
    },
    async get(key) {
      const { data, error } = await supabase.storage.from(BUCKET).download(key);
      if (error || !data) return null;
      return { key, body: new Uint8Array(await data.arrayBuffer()), contentType: data.type || "application/octet-stream" };
    },
    async delete(keys) {
      if (keys.length === 0) return;
      await supabase.storage.from(BUCKET).remove(keys);
    },
    async list(prefix) {
      const folder = prefix.replace(/\/$/, "");
      const { data } = await supabase.storage.from(BUCKET).list(folder, { limit: 1000 });
      return (data ?? []).map((item) => `${folder}/${item.name}`);
    },
    async presignPut(key, contentType) {
      const signed = await supabase.storage.from(BUCKET).createSignedUploadUrl(key);
      if (signed.error || !signed.data?.signedUrl) throw new Error(signed.error?.message || "Envoi impossible.");
      return { key, url: signed.data.signedUrl, headers: { "Content-Type": contentType }, method: "PUT" };
    },
    async presignGet(key, expiresSeconds = 120) {
      const signed = await supabase.storage.from(BUCKET).createSignedUrl(key, expiresSeconds);
      if (signed.error || !signed.data?.signedUrl) throw new Error("Lecture impossible.");
      return signed.data.signedUrl;
    },
  };
}
