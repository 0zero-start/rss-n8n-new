import { randomUUID } from "node:crypto";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import {
  createProjectRepository,
  resetProjectRepositoryDatabase
} from "../../src/db/project-repository";
import { closeDatabase, createDatabase } from "../../src/db/client";
import { validContent } from "../fixtures/news";

const databaseUrl =
  process.env.DATABASE_URL ??
  "postgres://postgres:postgres@127.0.0.1:55432/news_visual_test";

describe("project repository", () => {
  const database = createDatabase(databaseUrl);
  const repo = createProjectRepository(database);

  beforeEach(async () => {
    await resetProjectRepositoryDatabase(database);
  });

  afterAll(async () => {
    await closeDatabase(database);
  });

  it("creates the first immutable version with a draft project", async () => {
    const project = await repo.create(validContent);

    expect(project.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
    );
    expect(project.currentVersion).toBe(1);
    expect(project.state).toBe("draft");

    const versions = await repo.listVersions(project.id);
    expect(versions).toHaveLength(1);
    expect(versions[0]).toMatchObject({
      projectId: project.id,
      versionNumber: 1,
      actor: "human",
      content: validContent
    });
  });

  it("creates a new immutable version when edited", async () => {
    const project = await repo.create(validContent);
    const next = await repo.saveVersion(
      project.id,
      { ...validContent, title: "修改后的标题" },
      "human"
    );

    expect(next.versionNumber).toBe(2);
    expect(next.content.title).toBe("修改后的标题");
    expect(await repo.listVersions(project.id)).toHaveLength(2);
  });

  it("rejects saving a version for a missing project", async () => {
    await expect(
      repo.saveVersion(randomUUID(), validContent, "human")
    ).rejects.toThrow("PROJECT_NOT_FOUND");
  });
});
