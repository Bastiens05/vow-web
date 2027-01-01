export type ZipJpegRef = {
  path: string;
  name: string;
  method: number;
  compressed: number;
  uncompressed: number;
  localOffset: number;
};

export type ZipJpeg = ZipJpegRef & { bytes: Uint8Array };

function u16(view: DataView, offset: number): number {
  return view.getUint16(offset, true);
}

function u32(view: DataView, offset: number): number {
  return view.getUint32(offset, true);
}

function u64(view: DataView, offset: number): number {
  const value = view.getBigUint64(offset, true);
  if (value > BigInt(Number.MAX_SAFE_INTEGER)) throw new Error("Archive trop grande.");
  return Number(value);
}

async function sliceBytes(file: Blob, start: number, length: number): Promise<Uint8Array> {
  if (start < 0 || length < 0 || start + length > file.size) throw new Error("Archive illisible.");
  return new Uint8Array(await file.slice(start, start + length).arrayBuffer());
}

async function inflate(data: Uint8Array): Promise<Uint8Array> {
  if (typeof DecompressionStream === "undefined") throw new Error("Ce navigateur ne peut pas lire l'archive.");
  const stream = new Blob([data as BlobPart]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

function findSignature(bytes: Uint8Array, signature: number): number {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  for (let offset = bytes.length - 4; offset >= 0; offset -= 1) {
    if (u32(view, offset) === signature) return offset;
  }
  return -1;
}

function zip64Extra(extra: Uint8Array, compressed: number, uncompressed: number, localOffset: number) {
  const view = new DataView(extra.buffer, extra.byteOffset, extra.byteLength);
  let cursor = 0;
  while (cursor + 4 <= extra.length) {
    const id = u16(view, cursor);
    const size = u16(view, cursor + 2);
    const start = cursor + 4;
    if (id === 0x0001) {
      let at = start;
      let nextUncompressed = uncompressed;
      let nextCompressed = compressed;
      let nextOffset = localOffset;
      if (uncompressed === 0xffffffff) {
        nextUncompressed = u64(view, at);
        at += 8;
      }
      if (compressed === 0xffffffff) {
        nextCompressed = u64(view, at);
        at += 8;
      }
      if (localOffset === 0xffffffff) nextOffset = u64(view, at);
      return { compressed: nextCompressed, uncompressed: nextUncompressed, localOffset: nextOffset };
    }
    cursor = start + size;
  }
  return { compressed, uncompressed, localOffset };
}

async function centralDirectory(file: Blob): Promise<{ offset: number; count: number }> {
  const tailSize = Math.min(file.size, 65557);
  const tail = await sliceBytes(file, file.size - tailSize, tailSize);
  const eocd = findSignature(tail, 0x06054b50);
  if (eocd < 0) throw new Error("Archive illisible.");
  const view = new DataView(tail.buffer, tail.byteOffset, tail.byteLength);
  let count = u16(view, eocd + 10);
  let offset = u32(view, eocd + 16);
  if (count === 0xffff || offset === 0xffffffff) {
    const locatorAt = file.size - tailSize + eocd - 20;
    const locator = await sliceBytes(file, locatorAt, 20);
    const locatorView = new DataView(locator.buffer, locator.byteOffset, locator.byteLength);
    if (u32(locatorView, 0) !== 0x07064b50) throw new Error("Archive ZIP64 illisible.");
    const zip64At = u64(locatorView, 8);
    const zip64 = await sliceBytes(file, zip64At, 56);
    const zip64View = new DataView(zip64.buffer, zip64.byteOffset, zip64.byteLength);
    if (u32(zip64View, 0) !== 0x06064b50) throw new Error("Archive ZIP64 illisible.");
    count = u64(zip64View, 32);
    offset = u64(zip64View, 48);
  }
  return { offset, count };
}

/** Indexe un zip Pixieset « Gallery Download » sans charger l'archive entière. */
export async function listZipJpegs(file: Blob): Promise<ZipJpegRef[]> {
  const central = await centralDirectory(file);
  const files: ZipJpegRef[] = [];
  let cursor = central.offset;
  for (let index = 0; index < central.count; index += 1) {
    const header = await sliceBytes(file, cursor, 46);
    const view = new DataView(header.buffer, header.byteOffset, header.byteLength);
    if (u32(view, 0) !== 0x02014b50) throw new Error("Archive illisible.");
    const method = u16(view, 10);
    let compressed = u32(view, 20);
    let uncompressed = u32(view, 24);
    const nameLen = u16(view, 28);
    const extraLen = u16(view, 30);
    const commentLen = u16(view, 32);
    let localOffset = u32(view, 42);
    const nameBytes = await sliceBytes(file, cursor + 46, nameLen);
    const extra = extraLen ? await sliceBytes(file, cursor + 46 + nameLen, extraLen) : new Uint8Array();
    const resolved = zip64Extra(extra, compressed, uncompressed, localOffset);
    compressed = resolved.compressed;
    uncompressed = resolved.uncompressed;
    localOffset = resolved.localOffset;
    const path = new TextDecoder().decode(nameBytes);
    cursor += 46 + nameLen + extraLen + commentLen;
    if (path.endsWith("/") || path.includes("__MACOSX")) continue;
    const lower = path.toLowerCase();
    if (!lower.endsWith(".jpg") && !lower.endsWith(".jpeg")) continue;
    const name = path.split("/").filter(Boolean).pop() || path;
    files.push({ path, name, method, compressed, uncompressed, localOffset });
  }
  return files;
}

/** Lit une seule photo du zip. */
export async function readZipJpeg(file: Blob, entry: ZipJpegRef): Promise<Uint8Array> {
  const local = await sliceBytes(file, entry.localOffset, 30);
  const view = new DataView(local.buffer, local.byteOffset, local.byteLength);
  if (u32(view, 0) !== 0x04034b50) throw new Error("Archive illisible.");
  const nameLen = u16(view, 26);
  const extraLen = u16(view, 28);
  const payload = await sliceBytes(file, entry.localOffset + 30 + nameLen + extraLen, entry.compressed);
  if (entry.method === 0) return payload;
  if (entry.method === 8) return inflate(payload);
  throw new Error("Compression ZIP non prise en charge.");
}

/** Compatibilité des tests : lit un petit zip déjà en mémoire. */
export async function readZipJpegs(buffer: ArrayBuffer): Promise<ZipJpeg[]> {
  const file = new Blob([buffer]);
  const entries = await listZipJpegs(file);
  const files: ZipJpeg[] = [];
  for (const entry of entries) files.push({ ...entry, bytes: await readZipJpeg(file, entry) });
  return files;
}
