import { NextResponse, type NextRequest } from "next/server";
import { requireApiKey } from "../../../../../../auth/api-key";
import { getDatabase } from "../../../../../../db/client";
import { createProjectRepository } from "../../../../../../db/project-repository";
import { apiError } from "../../../../../../http/errors";
import {
  closeRenderQueue,
  createRenderQueue,
  enqueueRender
} from "../../../../../../queue/render-queue";
import type { TemplatePreset } from "../../../../../../templates/types";

type RouteContext = {
  params: Promise<{ id: string }>;
};

function isTemplatePreset(value: unknown): value is TemplatePreset {
  return (
    value === "wechat-cover" ||
    value === "wechat-secondary" ||
    value === "article-card"
  );
}

export async function POST(request: NextRequest, context: RouteContext) {
  const authError = requireApiKey(request);
  if (authError) return authError;

  const { id } = await context.params;
  const repo = createProjectRepository(getDatabase());
  const project = await repo.getProject(id);
  if (!project) return apiError("PROJECT_NOT_FOUND", 404);
  if (project.state !== "approved") {
    return apiError("PROJECT_NOT_APPROVED", 409);
  }

  const body = (await request.json()) as { presets?: unknown[] };
  const presets = body.presets?.filter(isTemplatePreset) ?? [];
  if (presets.length === 0) return apiError("RENDER_PRESETS_REQUIRED", 422);

  const versions = await repo.listVersions(id);
  const version = versions.at(-1);
  if (!version) return apiError("PROJECT_VERSION_NOT_FOUND", 404);

  const queue = createRenderQueue(process.env.REDIS_URL);
  try {
    const job = await enqueueRender(queue, {
      projectId: id,
      versionId: version.id,
      presets,
      idempotencyKey:
        request.headers.get("idempotency-key") ??
        `render:${id}:${version.id}:${presets.join(",")}`
    });

    return NextResponse.json(
      {
        jobId: job.id,
        statusUrl: `/api/v1/jobs/${job.id}`
      },
      { status: 202 }
    );
  } finally {
    await closeRenderQueue(queue);
  }
}
