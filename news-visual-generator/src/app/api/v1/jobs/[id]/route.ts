import { NextResponse, type NextRequest } from "next/server";
import { requireApiKey } from "../../../../../auth/api-key";
import {
  closeRenderQueue,
  createRenderQueue
} from "../../../../../queue/render-queue";
import { apiError } from "../../../../../http/errors";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(request: NextRequest, context: RouteContext) {
  const authError = requireApiKey(request);
  if (authError) return authError;

  const { id } = await context.params;
  const queue = createRenderQueue(process.env.REDIS_URL);
  try {
    const job = await queue.queue.getJob(id);
    if (!job) return apiError("JOB_NOT_FOUND", 404);

    return NextResponse.json({
      jobId: job.id,
      state: await job.getState(),
      result: job.returnvalue ?? null,
      failedReason: job.failedReason ?? null
    });
  } finally {
    await closeRenderQueue(queue);
  }
}
