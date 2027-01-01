import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import type { ObjectStore } from "./object-store";

export function localGalleryDir(env: Record<string, string | undefined> = process.env): string {
  return env.GALLERY_LOCAL_DIR?.trim() || join(process.cwd(), ".gallery-local");
}

export function createLocalStore(root = localGalleryDir()): ObjectStore {
  const pathFor = (key: string) => join(root, key);
  return {
    backend: "supabase",
    async put(object) {
      const file = pathFor(object.key);
      await mkdir(dirname(file), { recursive: true });
      await writeFile(file, object.body);
    },
    async get(key) {
      try {
        const body = await readFile(pathFor(key));
        return { key, body: new Uint8Array(body), contentType: "application/octet-stream" };
      } catch {
        return null;
      }
    },
    async delete(keys) {
      await Promise.all(keys.map((key) => rm(pathFor(key), { force: true })));
    },
    async list(prefix) {
      try {
        const names = await readdir(join(root, prefix));
        return names.map((name) => `${prefix.replace(/\/$/, "")}/${name}`);
      } catch {
        return [];
      }
    },
    async presignPut(key) {
      return { key, url: `/api/galerie/local?key=${encodeURIComponent(key)}`, headers: {}, method: "PUT" };
    },
    async presignGet(key) {
      return `/api/galerie/local?key=${encodeURIComponent(key)}`;
    },
  };
}
