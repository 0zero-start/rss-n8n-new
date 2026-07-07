import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  closeRenderQueue,
  createRenderQueue,
  enqueueRender
} from "../../src/queue/render-queue";
import {
  closeRenderWorker,
  createRenderWorker
} from "../../src/worker";
import { waitForRenderJob } from "../helpers/jobs";

const redisUrl = process.env.REDIS_URL ?? "redis://127.0.0.1:56379";

describe("render worker", () => {
  const queue = createRenderQueue(redisUrl);
  const worker = createRenderWorker(redisUrl, async (payload) => ({
    exports: payload.presets.map((preset) => ({
      preset,
      objectKey: `exports/${payload.versionId}/${preset}.webp`
    })),
    overflowFields: []
  }));

  beforeAll(async () => {
    await queue.queue.drain(true);
  });

  afterAll(async () => {
    await closeRenderWorker(worker);
    await closeRenderQueue(queue);
  });

  it("renders all selected presets and records exports", async () => {
    const job = await enqueueRender(queue, {
      projectId: "project-1",
      versionId: "version-1",
      presets: ["wechat-cover", "article-card"],
      idempotencyKey: "render-1"
    });

    const result = await waitForRenderJob(job, queue.events);

    expect(result.exports.map((item) => item.preset)).toEqual([
      "wechat-cover",
      "article-card"
    ]);
    expect(result.overflowFields).toEqual([]);
  });

  it("uses the idempotency key as the BullMQ job id", async () => {
    const first = await enqueueRender(queue, {
      projectId: "project-1",
      versionId: "version-1",
      presets: ["wechat-cover"],
      idempotencyKey: "same-render"
    });
    const second = await enqueueRender(queue, {
      projectId: "project-1",
      versionId: "version-1",
      presets: ["wechat-cover"],
      idempotencyKey: "same-render"
    });

    expect(second.id).toBe(first.id);
  });
});
