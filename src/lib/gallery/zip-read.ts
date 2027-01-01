export type ZipJpeg = {
  path: string;
  name: string;
  bytes: Uint8Array;
};

function u16(view: DataView, offset: number): number {
  return view.getUint16(offset, true);
}

function u32(view: DataView, offset: number): number {
  return view.getUint32(offset, true);
}

async function inflate(data: Uint8Array): Promise<Uint8Array> {
  if (typeof DecompressionStream === "undefined") {
    throw new Error("Ce navigateur ne peut pas lire l'archive.");
  }
  const stream = new Blob([data as BlobPart]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

function findEocd(bytes: Uint8Array): number {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  for (let offset = bytes.length - 22; offset >= 0; offset -= 1) {
    if (u32(view, offset) === 0x06054b50) return offset;
  }
  return -1;
}

/** Lit une archive ZIP Pixieset, dossier par dossier, sans tout décompresser d'un coup. */
export async function readZipJpegs(buffer: ArrayBuffer): Promise<ZipJpeg[]> {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  const eocd = findEocd(bytes);
  if (eocd < 0) throw new Error("Archive illisible.");
  const count = u16(view, eocd + 10);
  let cursor = u32(view, eocd + 16);
  const files: ZipJpeg[] = [];
  for (let index = 0; index < count; index += 1) {
    if (u32(view, cursor) !== 0x02014b50) throw new Error("Archive illisible.");
    const method = u16(view, cursor + 10);
    const compressed = u32(view, cursor + 20);
    const nameLen = u16(view, cursor + 28);
    const extraLen = u16(view, cursor + 30);
    const commentLen = u16(view, cursor + 32);
    const localOffset = u32(view, cursor + 42);
    const path = new TextDecoder().decode(bytes.subarray(cursor + 46, cursor + 46 + nameLen));
    cursor += 46 + nameLen + extraLen + commentLen;
    if (path.endsWith("/") || path.includes("__MACOSX")) continue;
    const lower = path.toLowerCase();
    if (!lower.endsWith(".jpg") && !lower.endsWith(".jpeg")) continue;
    if (u32(view, localOffset) !== 0x04034b50) throw new Error("Archive illisible.");
    const localName = u16(view, localOffset + 26);
    const localExtra = u16(view, localOffset + 28);
    const dataStart = localOffset + 30 + localName + localExtra;
    const payload = bytes.subarray(dataStart, dataStart + compressed);
    const raw = method === 0 ? payload : method === 8 ? await inflate(payload) : null;
    if (!raw) continue;
    const name = path.split("/").filter(Boolean).pop() || path;
    files.push({ path, name, bytes: raw });
  }
  return files;
}
