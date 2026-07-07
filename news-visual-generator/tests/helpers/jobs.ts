import { QueueEvents, type Job } from "bullmq";
import type { RenderJobResult } from "../../src/queue/render-queue";

export async function waitForRenderJob(
  job: Job,
  queueEvents: QueueEvents
): Promise<RenderJobResult> {
  return (await job.waitUntilFinished(queueEvents, 15_000)) as RenderJobResult;
}
