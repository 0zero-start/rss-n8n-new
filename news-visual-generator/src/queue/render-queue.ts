import { Queue, QueueEvents, type JobsOptions } from "bullmq";
import { createRedisConnection } from "./connection";
import type { TemplatePreset } from "../templates/types";

export const renderQueueName = "render";

export const renderJobOptions = {
  attempts: 3,
  backoff: { type: "exponential", delay: 2_000 },
  removeOnComplete: 100,
  removeOnFail: 500
} as const satisfies JobsOptions;

export type RenderJobPayload = {
  projectId: string;
  versionId: string;
  presets: TemplatePreset[];
  idempotencyKey: string;
};

export type RenderJobResult = {
  exports: Array<{
    preset: TemplatePreset;
    objectKey: string;
  }>;
  overflowFields: string[];
};

export type RenderQueueHandle = {
  queue: Queue<RenderJobPayload, RenderJobResult, string>;
  events: QueueEvents;
  close(): Promise<void>;
};

export function createRenderQueue(redisUrl?: string): RenderQueueHandle {
  const queueConnection = createRedisConnection(redisUrl);
  const eventsConnection = createRedisConnection(redisUrl);
  const queue = new Queue<RenderJobPayload, RenderJobResult, string>(
    renderQueueName,
    {
      connection: queueConnection
    }
  );
  const events = new QueueEvents(renderQueueName, {
    connection: eventsConnection
  });

  return {
    queue,
    events,
    async close() {
      await queue.close();
      await events.close();
    }
  };
}

export async function enqueueRender(
  handle: RenderQueueHandle,
  payload: RenderJobPayload
) {
  return handle.queue.add("render", payload, {
    ...renderJobOptions,
    jobId: payload.idempotencyKey
  });
}

export async function closeRenderQueue(handle: RenderQueueHandle) {
  await handle.close();
}
