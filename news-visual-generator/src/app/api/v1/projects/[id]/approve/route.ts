import { NextResponse, type NextRequest } from "next/server";
import { requireAdminSession } from "../../../../../../auth/api-key";
import { getDatabase } from "../../../../../../db/client";
import { createProjectRepository } from "../../../../../../db/project-repository";
import { canTransition } from "../../../../../../domain/project-state";
import { apiError } from "../../../../../../http/errors";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(request: NextRequest, context: RouteContext) {
  const adminError = requireAdminSession(request);
  if (adminError) return adminError;

  const { id } = await context.params;
  const repo = createProjectRepository(getDatabase());
  const project = await repo.getProject(id);
  if (!project) return apiError("PROJECT_NOT_FOUND", 404);
  if (!canTransition(project.state, "approved", "human")) {
    return apiError("INVALID_PROJECT_TRANSITION", 409);
  }

  const approved = await repo.setProjectState(id, "approved");
  return NextResponse.json({ project: approved });
}
