import type { ObjectStore, PresignPut, StoredObject } from "./object-store";

export function createMemoryStore(): ObjectStore & { objects: Map<string, StoredObject> } {
  const objects = new Map<string, StoredObject>();
  return {
    backend: "supabase",
    objects,
    async put(object) {
      objects.set(object.key, object);
    },
    async get(key) {
      return objects.get(key) ?? null;
    },
    async delete(keys) {
      for (const key of keys) objects.delete(key);
    },
    async list(prefix) {
      return [...objects.keys()].filter((key) => key.startsWith(prefix));
    },
    async presignPut(key, contentType): Promise<PresignPut> {
      return { key, url: `memory://${key}`, headers: { "Content-Type": contentType }, method: "PUT" };
    },
    async presignGet(key) {
      return `memory://${key}`;
    },
  };
}
