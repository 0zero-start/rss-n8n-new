import { Worker } from "bullmq";
import { createRedisConnection } from "../queue/connection";
import {
  renderQueueName,
  type RenderJobPayload,
  type RenderJobResult
} from "../queue/render-queue";

export type RenderProcessor = (
  payload: RenderJobPayload
) => Promise<RenderJobResult>;

export type RenderWorkerHandle = {
  worker: Worker<RenderJobPayload, RenderJobResult>;
  close(): Promise<void>;
};

export function createRenderWorker(
  redisUrl: string | undefined,
  processor: RenderProcessor,
  options: { concurrency?: number } = {}
): RenderWorkerHandle {
  const connection = createRedisConnection(redisUrl);
  const worker = new Worker<RenderJobPayload, RenderJobResult>(
    renderQueueName,
    (job) => processor(job.data),
    {
      concurrency: options.concurrency ?? 2,
      connection
    }
  );

  return {
    worker,
    async close() {
      await worker.close();
    }
  };
}

export async function closeRenderWorker(handle: RenderWorkerHandle) {
  await handle.close();
}
