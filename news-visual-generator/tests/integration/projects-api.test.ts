import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it } from "vitest";
import { hashApiKey } from "../../src/auth/api-key";
import { createDatabase } from "../../src/db/client";
import {
  createProjectRepository,
  resetProjectRepositoryDatabase
} from "../../src/db/project-repository";
import { POST as approveProject } from "../../src/app/api/v1/projects/[id]/approve/route";
import { POST as renderProject } from "../../src/app/api/v1/projects/[id]/render/route";
import { validContent } from "../fixtures/news";

const databaseUrl =
  process.env.DATABASE_URL ??
  "postgres://postgres:postgres@127.0.0.1:55432/news_visual_test";

function request(
  path: string,
  init: ConstructorParameters<typeof NextRequest>[1] = {}
) {
  return new NextRequest(`http://127.0.0.1${path}`, init);
}

describe("projects API", () => {
  const database = createDatabase(databaseUrl);
  const repo = createProjectRepository(database);

  beforeEach(async () => {
    process.env.API_KEY_PEPPER = "test-pepper";
    process.env.API_KEY_HASH = hashApiKey("valid-api-key", "test-pepper");
    process.env.ADMIN_SECRET = "admin-secret";
    await resetProjectRepositoryDatabase(database);
  });

  it("rejects render before human approval", async () => {
    const project = await repo.create(validContent);
    const response = await renderProject(
      request(`/api/v1/projects/${project.id}/render`, {
        method: "POST",
        headers: {
          authorization: "Bearer valid-api-key",
          "content-type": "application/json"
        },
        body: JSON.stringify({ presets: ["wechat-cover"] })
      }),
      { params: Promise.resolve({ id: project.id }) }
    );

    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toMatchObject({
      error: { code: "PROJECT_NOT_APPROVED" }
    });
  });

  it("does not allow an API key to approve a project", async () => {
    const project = await repo.create(validContent);
    const response = await approveProject(
      request(`/api/v1/projects/${project.id}/approve`, {
        method: "POST",
        headers: { authorization: "Bearer valid-api-key" }
      }),
      { params: Promise.resolve({ id: project.id }) }
    );

    expect(response.status).toBe(403);
    await expect(response.json()).resolves.toMatchObject({
      error: { code: "ADMIN_SESSION_REQUIRED" }
    });
  });
});
