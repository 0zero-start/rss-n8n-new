import { asc, eq } from "drizzle-orm";
import {
  NewsContentSchema,
  type NewsContent
} from "../domain/news-content";
import type { Database } from "./client";
import {
  aiJobs,
  apiKeys,
  assets,
  auditLogs,
  projectVersions,
  projects,
  renderJobs
} from "./schema";
import type { ProjectState } from "../domain/project-state";

type VersionActor = "human" | "ai";

export type Project = typeof projects.$inferSelect;
export type ProjectVersion = Omit<
  typeof projectVersions.$inferSelect,
  "content"
> & {
  content: NewsContent;
};

function parseContent(content: unknown): NewsContent {
  return NewsContentSchema.parse(content);
}

function mapVersion(row: typeof projectVersions.$inferSelect): ProjectVersion {
  return {
    ...row,
    content: parseContent(row.content)
  };
}

export function createProjectRepository(database: Database) {
  return {
    async create(content: NewsContent): Promise<Project> {
      const parsed = NewsContentSchema.parse(content);

      return database.db.transaction(async (tx) => {
        const [project] = await tx
          .insert(projects)
          .values({ currentVersion: 1, state: "draft" })
          .returning();

        if (!project) throw new Error("PROJECT_CREATE_FAILED");

        await tx.insert(projectVersions).values({
          projectId: project.id,
          versionNumber: 1,
          content: parsed,
          actor: "human"
        });

        return project;
      });
    },

    async saveVersion(
      projectId: string,
      content: NewsContent,
      actor: VersionActor
    ): Promise<ProjectVersion> {
      const parsed = NewsContentSchema.parse(content);

      return database.db.transaction(async (tx) => {
        const [project] = await tx
          .select()
          .from(projects)
          .where(eq(projects.id, projectId))
          .for("update");

        if (!project) throw new Error("PROJECT_NOT_FOUND");

        const versionNumber = project.currentVersion + 1;
        const [version] = await tx
          .insert(projectVersions)
          .values({
            projectId,
            versionNumber,
            content: parsed,
            actor
          })
          .returning();

        if (!version) throw new Error("PROJECT_VERSION_CREATE_FAILED");

        await tx
          .update(projects)
          .set({ currentVersion: versionNumber, updatedAt: new Date() })
          .where(eq(projects.id, projectId));

        return mapVersion(version);
      });
    },

    async listVersions(projectId: string): Promise<ProjectVersion[]> {
      const rows = await database.db
        .select()
        .from(projectVersions)
        .where(eq(projectVersions.projectId, projectId))
        .orderBy(asc(projectVersions.versionNumber));

      return rows.map(mapVersion);
    },

    async getProject(projectId: string): Promise<Project | null> {
      const [project] = await database.db
        .select()
        .from(projects)
        .where(eq(projects.id, projectId));

      return project ?? null;
    },

    async setProjectState(
      projectId: string,
      state: ProjectState
    ): Promise<Project> {
      const [project] = await database.db
        .update(projects)
        .set({ state, updatedAt: new Date() })
        .where(eq(projects.id, projectId))
        .returning();

      if (!project) throw new Error("PROJECT_NOT_FOUND");
      return project;
    }
  };
}

export async function resetProjectRepositoryDatabase(
  database: Database
): Promise<void> {
  await database.db.delete(auditLogs);
  await database.db.delete(apiKeys);
  await database.db.delete(renderJobs);
  await database.db.delete(aiJobs);
  await database.db.delete(assets);
  await database.db.delete(projectVersions);
  await database.db.delete(projects);
}
