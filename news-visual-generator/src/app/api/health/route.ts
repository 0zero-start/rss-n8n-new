import { HeadBucketCommand, S3Client } from "@aws-sdk/client-s3";
import IORedis from "ioredis";
import { NextResponse } from "next/server";
import { getDatabase } from "../../../db/client";

type DependencyStatus = "ok" | "error";

export type HealthResult = {
  status: DependencyStatus;
  postgres: DependencyStatus;
  redis: DependencyStatus;
  storage: DependencyStatus;
};

type HealthChecks = {
  postgres(): Promise<DependencyStatus>;
  redis(): Promise<DependencyStatus>;
  storage(): Promise<DependencyStatus>;
};

async function checkPostgres(): Promise<DependencyStatus> {
  try {
    await getDatabase().client`select 1`;
    return "ok";
  } catch {
    return "error";
  }
}

async function checkRedis(): Promise<DependencyStatus> {
  const client = new IORedis(process.env.REDIS_URL ?? "redis://127.0.0.1:6379");
  try {
    await client.ping();
    return "ok";
  } catch {
    return "error";
  } finally {
    await client.quit().catch(() => undefined);
  }
}

async function checkStorage(): Promise<DependencyStatus> {
  const bucket = process.env.ASSET_STORAGE_BUCKET;
  if (!bucket) return "ok";

  const client = new S3Client({
    endpoint: process.env.S3_ENDPOINT,
    forcePathStyle: true,
    region: process.env.S3_REGION ?? "us-east-1",
    credentials:
      process.env.S3_ACCESS_KEY_ID && process.env.S3_SECRET_ACCESS_KEY
        ? {
            accessKeyId: process.env.S3_ACCESS_KEY_ID,
            secretAccessKey: process.env.S3_SECRET_ACCESS_KEY
          }
        : undefined
  });

  try {
    await client.send(new HeadBucketCommand({ Bucket: bucket }));
    return "ok";
  } catch {
    return "error";
  }
}

export async function checkHealth(
  checks: HealthChecks = {
    postgres: checkPostgres,
    redis: checkRedis,
    storage: checkStorage
  }
): Promise<HealthResult> {
  const [postgres, redis, storage] = await Promise.all([
    checks.postgres(),
    checks.redis(),
    checks.storage()
  ]);

  return {
    status: postgres === "ok" && redis === "ok" && storage === "ok" ? "ok" : "error",
    postgres,
    redis,
    storage
  };
}

export async function GET() {
  const health = await checkHealth();
  return NextResponse.json(health, {
    status: health.status === "ok" ? 200 : 503
  });
}
