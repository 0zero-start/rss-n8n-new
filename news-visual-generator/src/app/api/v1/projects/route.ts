import { NextResponse, type NextRequest } from "next/server";
import { requireApiKey } from "../../../../auth/api-key";
import { getDatabase } from "../../../../db/client";
import { createProjectRepository } from "../../../../db/project-repository";
import { NewsContentSchema } from "../../../../domain/news-content";
import { apiError } from "../../../../http/errors";

export async function POST(request: NextRequest) {
  const authError = requireApiKey(request);
  if (authError) return authError;

  const content = NewsContentSchema.safeParse(await request.json());
  if (!content.success) return apiError("INVALID_NEWS_CONTENT", 422);

  const repo = createProjectRepository(getDatabase());
  const project = await repo.create(content.data);

  return NextResponse.json({ project }, { status: 201 });
}
