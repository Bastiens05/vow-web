import {
  CompleteMultipartUploadCommand,
  CreateMultipartUploadCommand,
  DeleteObjectsCommand,
  GetObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
  UploadPartCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { MULTIPART_PART_SIZE, MULTIPART_THRESHOLD } from "@/lib/domain/gallery-catalog";
import { r2Endpoint, type MultipartUpload, type ObjectStore, type StoredObject } from "./object-store";

export function createR2Store(env: Record<string, string | undefined> = process.env): ObjectStore {
  const accountId = env.R2_ACCOUNT_ID ?? "";
  const bucket = env.R2_BUCKET ?? "";
  const client = new S3Client({
    region: "auto",
    endpoint: r2Endpoint(accountId, env.R2_ENDPOINT),
    credentials: {
      accessKeyId: env.R2_ACCESS_KEY_ID ?? "",
      secretAccessKey: env.R2_SECRET_ACCESS_KEY ?? "",
    },
  });
  return {
    backend: "r2",
    async put(object: StoredObject) {
      await client.send(
        new PutObjectCommand({
          Bucket: bucket,
          Key: object.key,
          Body: object.body,
          ContentType: object.contentType,
        }),
      );
    },
    async get(key: string) {
      try {
        const result = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
        const bytes = await result.Body?.transformToByteArray();
        if (!bytes) return null;
        return { key, body: bytes, contentType: result.ContentType || "application/octet-stream" };
      } catch {
        return null;
      }
    },
    async delete(keys: string[]) {
      if (keys.length === 0) return;
      await client.send(new DeleteObjectsCommand({ Bucket: bucket, Delete: { Objects: keys.map((Key) => ({ Key })) } }));
    },
    async list(prefix: string) {
      const result = await client.send(new ListObjectsV2Command({ Bucket: bucket, Prefix: prefix }));
      return (result.Contents ?? []).map((item) => item.Key).filter((key): key is string => Boolean(key));
    },
    async presignPut(key, contentType, expiresSeconds = 900) {
      const url = await getSignedUrl(
        client,
        new PutObjectCommand({ Bucket: bucket, Key: key, ContentType: contentType }),
        { expiresIn: expiresSeconds },
      );
      return { key, url, headers: { "Content-Type": contentType }, method: "PUT" as const };
    },
    async presignGet(key, expiresSeconds = 120) {
      return getSignedUrl(client, new GetObjectCommand({ Bucket: bucket, Key: key }), { expiresIn: expiresSeconds });
    },
    async createMultipart(key, contentType, size): Promise<MultipartUpload | null> {
      if (size < MULTIPART_THRESHOLD) return null;
      const created = await client.send(
        new CreateMultipartUploadCommand({ Bucket: bucket, Key: key, ContentType: contentType }),
      );
      if (!created.UploadId) throw new Error("Envoi multipart impossible.");
      const partCount = Math.ceil(size / MULTIPART_PART_SIZE);
      const parts = await Promise.all(
        Array.from({ length: partCount }, async (_, index) => {
          const partNumber = index + 1;
          const url = await getSignedUrl(
            client,
            new UploadPartCommand({ Bucket: bucket, Key: key, UploadId: created.UploadId, PartNumber: partNumber }),
            { expiresIn: 900 },
          );
          return { partNumber, url };
        }),
      );
      return { key, uploadId: created.UploadId, partSize: MULTIPART_PART_SIZE, parts };
    },
    async completeMultipart(key, uploadId, parts) {
      await client.send(
        new CompleteMultipartUploadCommand({
          Bucket: bucket,
          Key: key,
          UploadId: uploadId,
          MultipartUpload: {
            Parts: parts
              .slice()
              .sort((a, b) => a.partNumber - b.partNumber)
              .map((part) => ({ ETag: part.etag, PartNumber: part.partNumber })),
          },
        }),
      );
    },
  };
}
