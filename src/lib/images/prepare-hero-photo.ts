import { HERO_PHOTO_MAX_EDGE } from "@/lib/domain/hero-photo";
import { fittedSize, PHOTO_MAX_BYTES, safeFileName, validateUpload } from "@/lib/domain/uploads";

export async function prepareHeroPhoto(file: File): Promise<{ ok: true; file: File } | { ok: false; error: string }> {
  const check = validateUpload(file, "photo");
  if (!check.ok) return check;
  try {
    const bitmap = await createImageBitmap(file);
    try {
      const size = fittedSize(bitmap.width, bitmap.height, HERO_PHOTO_MAX_EDGE);
      const keepAlpha = file.type === "image/png" || file.type === "image/webp";
      const mime = keepAlpha ? "image/webp" : "image/jpeg";
      let blob = await paint(bitmap, size, mime, 0.84);
      if (blob && blob.size > PHOTO_MAX_BYTES) blob = await paint(bitmap, size, mime, 0.62);
      if (!blob) return { ok: false, error: "Cette image n'a pas pu être lue." };
      if (blob.size > PHOTO_MAX_BYTES) return { ok: false, error: "Le fichier doit faire moins de 8 Mo." };
      const base = safeFileName(file.name.replace(/\.[^.]+$/, "") || "photo");
      const ext = mime === "image/webp" ? "webp" : "jpg";
      return { ok: true, file: new File([blob], `${base}.${ext}`, { type: mime }) };
    } finally {
      bitmap.close();
    }
  } catch {
    return { ok: false, error: "Cette image n'a pas pu être lue." };
  }
}

function paint(bitmap: ImageBitmap, size: { width: number; height: number }, mime: string, quality: number) {
  const canvas = document.createElement("canvas");
  canvas.width = size.width;
  canvas.height = size.height;
  const context = canvas.getContext("2d");
  if (!context) return Promise.resolve(null);
  context.drawImage(bitmap, 0, 0, size.width, size.height);
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, mime, quality));
}
