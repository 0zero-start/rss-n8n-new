import { createHash } from "node:crypto";
import sharp from "sharp";

export const IMAGE_LIMITS = {
  bytes: 15 * 1024 * 1024,
  pixels: 40_000_000,
  redirects: 3
} as const;

export type NormalizedImageAsset = {
  bytes: Buffer;
  mime: "image/webp";
  sha256: string;
  objectKey: string;
  width: number;
  height: number;
};

export async function normalizeImageAsset(
  input: Buffer | Uint8Array
): Promise<NormalizedImageAsset> {
  const source = Buffer.from(input);
  if (source.byteLength > IMAGE_LIMITS.bytes) {
    throw new Error("IMAGE_TOO_LARGE");
  }

  const image = sharp(source, { limitInputPixels: IMAGE_LIMITS.pixels });
  const metadata = await image.metadata();
  if (!metadata.width || !metadata.height) {
    throw new Error("IMAGE_INVALID");
  }

  if (metadata.width * metadata.height > IMAGE_LIMITS.pixels) {
    throw new Error("IMAGE_TOO_MANY_PIXELS");
  }

  const bytes = await sharp(source, { limitInputPixels: IMAGE_LIMITS.pixels })
    .rotate()
    .webp({ quality: 90 })
    .toBuffer();
  const normalizedMetadata = await sharp(bytes).metadata();
  const sha256 = createHash("sha256").update(bytes).digest("hex");

  return {
    bytes,
    mime: "image/webp",
    sha256,
    objectKey: `assets/${sha256}.webp`,
    width: normalizedMetadata.width ?? metadata.width,
    height: normalizedMetadata.height ?? metadata.height
  };
}
