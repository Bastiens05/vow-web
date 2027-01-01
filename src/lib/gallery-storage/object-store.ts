export type StoredObject = {
  key: string;
  body: Uint8Array;
  contentType: string;
};

export type PresignPut = {
  key: string;
  url: string;
  headers: Record<string, string>;
  method: "PUT";
};

export type MultipartUpload = {
  key: string;
  uploadId: string;
  partSize: number;
  parts: { partNumber: number; url: string }[];
};

export interface ObjectStore {
  readonly backend: "r2" | "supabase" | "local";
  put(object: StoredObject): Promise<void>;
  get(key: string): Promise<StoredObject | null>;
  delete(keys: string[]): Promise<void>;
  list(prefix: string): Promise<string[]>;
  presignPut(key: string, contentType: string, expiresSeconds?: number): Promise<PresignPut>;
  presignGet(key: string, expiresSeconds?: number): Promise<string>;
  createMultipart?(key: string, contentType: string, size: number): Promise<MultipartUpload | null>;
  completeMultipart?(key: string, uploadId: string, parts: { partNumber: number; etag: string }[]): Promise<void>;
}

export function r2Configured(env: Record<string, string | undefined> = process.env): boolean {
  return Boolean(env.R2_ACCOUNT_ID && env.R2_ACCESS_KEY_ID && env.R2_SECRET_ACCESS_KEY && env.R2_BUCKET && env.R2_ENDPOINT);
}

export function r2Endpoint(accountId: string, endpoint?: string): string {
  const custom = endpoint?.trim();
  if (custom) return custom.replace(/\/$/, "");
  return `https://${accountId}.eu.r2.cloudflarestorage.com`;
}
