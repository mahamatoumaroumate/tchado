import "server-only";
import { randomUUID } from "node:crypto";
import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";

/* Product images are stored in Amazon S3 (Netlify's file system is read-only). */

const MAX_BYTES = 4 * 1024 * 1024; // 4 MB per image
const TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};

// Everything is read lazily so the build never fails when variables are missing.
function config() {
  const bucket = process.env.AMAZON_S3_BUCKET;
  const region = process.env.AMAZON_S3_REGION;
  const accessKeyId = process.env.AMAZON_AWS_ACCESS_KEY_ID;
  const secretAccessKey = process.env.AMAZON_AWS_SECRET_ACCESS_KEY;
  if (!bucket || !region || !accessKeyId || !secretAccessKey) {
    throw new Error("Image storage is not configured.");
  }
  const baseUrl = (
    process.env.AMAZON_S3_PUBLIC_URL ||
    `https://${bucket}.s3.${region}.amazonaws.com`
  ).replace(/\/$/, "");
  return { bucket, region, accessKeyId, secretAccessKey, baseUrl };
}

let client: S3Client | null = null;
function s3() {
  const c = config();
  client ??= new S3Client({
    region: c.region,
    credentials: {
      accessKeyId: c.accessKeyId,
      secretAccessKey: c.secretAccessKey,
    },
  });
  return client;
}

/** Uploads one image and returns its public URL. Throws an Error with a readable message. */
export async function saveProductImage(file: File): Promise<string> {
  const ext = TYPES[file.type];
  if (!ext) throw new Error("Only JPG, PNG, WebP or AVIF images are allowed.");
  if (file.size > MAX_BYTES) throw new Error("Image must be under 4 MB");

  const { bucket, baseUrl } = config();
  const key = `products/${randomUUID()}.${ext}`;

  await s3().send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: Buffer.from(await file.arrayBuffer()),
      ContentType: file.type,
      CacheControl: "public, max-age=31536000, immutable",
    }),
  );

  return `${baseUrl}/${key}`;
}

/** Deletes an image we uploaded. Ignores empty values and old local /uploads paths. */
export async function deleteProductImage(url: string | null | undefined) {
  if (!url) return;
  try {
    const { bucket, baseUrl } = config();
    if (!url.startsWith(`${baseUrl}/`)) return; // not one of ours
    const key = url.slice(baseUrl.length + 1);
    await s3().send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
  } catch (e) {
    console.error("deleteProductImage failed", e);
  }
}