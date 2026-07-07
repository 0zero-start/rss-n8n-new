import { NextResponse, type NextRequest } from "next/server";
import { requireApiKey } from "../../../../../auth/api-key";
import { getDatabase } from "../../../../../db/client";
import { createProjectRepository } from "../../../../../db/project-repository";
import { apiError } from "../../../../../http/errors";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(request: NextRequest, context: RouteContext) {
  const authError = requireApiKey(request);
  if (authError) return authError;

  const { id } = await context.params;
  const repo = createProjectRepository(getDatabase());
  const project = await repo.getProject(id);
  if (!project) return apiError("PROJECT_NOT_FOUND", 404);

  const versions = await repo.listVersions(id);
  return NextResponse.json({ project, versions });
}
