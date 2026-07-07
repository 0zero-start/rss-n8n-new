import {
  PutObjectCommand,
  S3Client,
  type S3ClientConfig
} from "@aws-sdk/client-s3";
import type { NormalizedImageAsset } from "./image-validation";

export type AssetStorage = {
  put(asset: NormalizedImageAsset): Promise<{ objectKey: string }>;
};

export type S3AssetStorageConfig = S3ClientConfig & {
  bucket: string;
};

export function createS3AssetStorage(config: S3AssetStorageConfig): AssetStorage {
  const client = new S3Client(config);

  return {
    async put(asset) {
      await client.send(
        new PutObjectCommand({
          Bucket: config.bucket,
          Key: asset.objectKey,
          Body: asset.bytes,
          ContentType: asset.mime,
          Metadata: {
            sha256: asset.sha256,
            width: String(asset.width),
            height: String(asset.height)
          }
        })
      );

      return { objectKey: asset.objectKey };
    }
  };
}

export function createConfiguredAssetStorage(
  env: NodeJS.ProcessEnv = process.env
): AssetStorage | null {
  const bucket = env.ASSET_STORAGE_BUCKET;
  if (!bucket) return null;

  return createS3AssetStorage({
    bucket,
    endpoint: env.S3_ENDPOINT,
    forcePathStyle: true,
    region: env.S3_REGION ?? "us-east-1",
    credentials:
      env.S3_ACCESS_KEY_ID && env.S3_SECRET_ACCESS_KEY
        ? {
            accessKeyId: env.S3_ACCESS_KEY_ID,
            secretAccessKey: env.S3_SECRET_ACCESS_KEY
          }
        : undefined
  });
}
