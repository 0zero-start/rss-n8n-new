# News Visual Generator MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a Dockerized web editor and REST API that turns reviewed news content into consistent WeChat cover, secondary-cover, and article-card images.

**Architecture:** A Next.js application owns UI and HTTP APIs while a BullMQ worker handles AI and Playwright rendering jobs. PostgreSQL stores projects and immutable versions, Redis stores jobs, and MinIO stores source and rendered assets; browser preview and server rendering share the same React templates.

**Tech Stack:** TypeScript, Next.js, React, Zod, Drizzle ORM, PostgreSQL, Redis, BullMQ, MinIO/S3, Sharp, Playwright, Vitest, Testing Library, Docker Compose.

---

## File map

- `news-visual-generator/src/domain/`: content contracts, state transitions, validation.
- `news-visual-generator/src/db/`: Drizzle schema, database client, repositories.
- `news-visual-generator/src/templates/`: design tokens and the three render templates.
- `news-visual-generator/src/render/`: HTML route contracts and Playwright renderer.
- `news-visual-generator/src/assets/`: upload/import validation and S3 storage.
- `news-visual-generator/src/ai/`: provider-neutral text and image adapters.
- `news-visual-generator/src/queue/`: BullMQ producers and job payloads.
- `news-visual-generator/src/app/`: editor pages, internal render routes, REST API.
- `news-visual-generator/src/worker/`: background consumers.
- `news-visual-generator/tests/`: unit, integration, visual, and end-to-end tests.
- `news-visual-generator/deploy/local/`: Docker Desktop composition and health checks.

### Task 1: Scaffold the application and test harness

**Files:**
- Create: `news-visual-generator/package.json`
- Create: `news-visual-generator/tsconfig.json`
- Create: `news-visual-generator/vitest.config.ts`
- Create: `news-visual-generator/src/app/layout.tsx`
- Create: `news-visual-generator/src/app/page.tsx`
- Test: `news-visual-generator/tests/unit/smoke.test.ts`

- [ ] **Step 1: Create a failing smoke test**

```ts
import { describe, expect, it } from "vitest";
import { APP_NAME } from "../../src/config/app";

describe("application config", () => {
  it("has a stable application name", () => {
    expect(APP_NAME).toBe("今日信号");
  });
});
```

- [ ] **Step 2: Install the pinned dependency set and verify failure**

Run:

```powershell
cd news-visual-generator
npm init -y
npm pkg set type=module private=true scripts.dev="next dev" scripts.build="next build" scripts.start="next start" scripts.test="vitest" scripts.typecheck="tsc --noEmit"
npm install next react react-dom zod drizzle-orm postgres bullmq ioredis @aws-sdk/client-s3 sharp playwright
npm install -D typescript @types/node @types/react @types/react-dom vitest @vitejs/plugin-react jsdom eslint eslint-config-next
npx vitest run tests/unit/smoke.test.ts
```

Expected: FAIL because `src/config/app.ts` does not exist.

- [ ] **Step 3: Add minimal app config and Next.js shell**

```ts
// src/config/app.ts
export const APP_NAME = "今日信号";
```

```tsx
// src/app/layout.tsx
import type { ReactNode } from "react";
import "./globals.css";

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="zh-CN"><body>{children}</body></html>;
}
```

```tsx
// src/app/page.tsx
import { APP_NAME } from "../config/app";
export default function HomePage() { return <main><h1>{APP_NAME}</h1></main>; }
```

- [ ] **Step 4: Run checks**

Run: `npm run test -- --run && npm run build`  
Expected: tests PASS and Next.js build exits 0.

- [ ] **Step 5: Commit**

```powershell
git add news-visual-generator
git commit -m "chore: scaffold news visual generator"
```

### Task 2: Define the canonical news contract and state machine

**Files:**
- Create: `news-visual-generator/src/domain/news-content.ts`
- Create: `news-visual-generator/src/domain/project-state.ts`
- Create: `news-visual-generator/tests/fixtures/news.ts`
- Test: `news-visual-generator/tests/unit/news-content.test.ts`
- Test: `news-visual-generator/tests/unit/project-state.test.ts`

- [ ] **Step 1: Write failing validation and transition tests**

```ts
import { expect, it } from "vitest";
import { NewsContentSchema } from "../../src/domain/news-content";
import { validContent } from "../fixtures/news";

it("requires exactly three points and a source URL", () => {
  const result = NewsContentSchema.safeParse({
    title: "平台正在重新定义 AI 购物入口",
    summary: "新一代产品开始替用户完成商品比较与行动执行。",
    points: ["一", "二"],
    sourceName: "官方博客",
    sourceUrl: "not-a-url",
    publishedAt: "2026-07-07T08:00:00+08:00",
    category: "电商观察"
  });
  expect(result.success).toBe(false);
});
```

```ts
// tests/fixtures/news.ts
export const validContent = {
  title: "平台正在重新定义 AI 购物入口",
  summary: "新一代产品开始替用户完成商品比较与行动执行。",
  points: ["产品转向执行购物任务", "流量分配可能变化", "商家需补齐结构化数据"],
  sourceName: "官方博客",
  sourceUrl: "https://example.com/article",
  publishedAt: "2026-07-07T08:00:00+08:00",
  category: "电商观察",
  needsReview: false
};
```

```ts
import { expect, it } from "vitest";
import { canTransition } from "../../src/domain/project-state";

it("does not allow AI to approve a project", () => {
  expect(canTransition("pending_review", "approved", "ai")).toBe(false);
  expect(canTransition("pending_review", "approved", "human")).toBe(true);
});
```

- [ ] **Step 2: Run tests and verify missing modules**

Run: `npx vitest run tests/unit/news-content.test.ts tests/unit/project-state.test.ts`  
Expected: FAIL with module-not-found errors.

- [ ] **Step 3: Implement schemas and explicit transitions**

```ts
// src/domain/news-content.ts
import { z } from "zod";

export const NewsContentSchema = z.object({
  title: z.string().trim().min(1).max(52),
  summary: z.string().trim().min(1).max(140),
  points: z.array(z.string().trim().min(1).max(70)).length(3),
  sourceName: z.string().trim().min(1).max(80),
  sourceUrl: z.string().url(),
  publishedAt: z.string().datetime({ offset: true }),
  category: z.string().trim().min(1).max(40),
  needsReview: z.boolean().default(false)
});
export type NewsContent = z.infer<typeof NewsContentSchema>;
```

```ts
// src/domain/project-state.ts
export type ProjectState = "draft" | "ai_processing" | "pending_review" | "approved" | "rendering" | "exported" | "ai_failed" | "asset_failed" | "render_failed";
export type Actor = "human" | "ai" | "worker";
const transitions: Record<ProjectState, ProjectState[]> = {
  draft: ["ai_processing", "pending_review"], ai_processing: ["pending_review", "ai_failed"],
  pending_review: ["approved", "ai_processing"], approved: ["rendering", "draft"],
  rendering: ["exported", "render_failed"], exported: ["draft"], ai_failed: ["ai_processing", "draft"],
  asset_failed: ["draft"], render_failed: ["rendering", "draft"]
};
export function canTransition(from: ProjectState, to: ProjectState, actor: Actor) {
  if (to === "approved" && actor !== "human") return false;
  return transitions[from].includes(to);
}
```

- [ ] **Step 4: Run tests**

Run: `npx vitest run tests/unit/news-content.test.ts tests/unit/project-state.test.ts`  
Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add news-visual-generator/src/domain news-visual-generator/tests/fixtures news-visual-generator/tests/unit
git commit -m "feat: define news content and project states"
```

### Task 3: Add PostgreSQL schema and immutable version repository

**Files:**
- Create: `news-visual-generator/src/db/schema.ts`
- Create: `news-visual-generator/src/db/client.ts`
- Create: `news-visual-generator/src/db/project-repository.ts`
- Create: `news-visual-generator/drizzle.config.ts`
- Create: `news-visual-generator/deploy/local/compose.test.yml`
- Test: `news-visual-generator/tests/integration/project-repository.test.ts`

- [ ] **Step 1: Write a failing repository test**

```ts
it("creates a new immutable version when edited", async () => {
  const project = await repo.create(validContent);
  const next = await repo.saveVersion(project.id, { ...validContent, title: "修改后的标题" }, "human");
  expect(next.versionNumber).toBe(2);
  expect((await repo.listVersions(project.id))).toHaveLength(2);
});
```

- [ ] **Step 2: Start test PostgreSQL and verify failure**

Run: `docker compose -f deploy/local/compose.test.yml up -d postgres-test && npx vitest run tests/integration/project-repository.test.ts`  
Expected: FAIL because repository and tables do not exist.

- [ ] **Step 3: Implement tables and transaction-based version creation**

Use UUID primary keys. Create `projects`, `project_versions`, `assets`, `ai_jobs`, `render_jobs`, `api_keys`, and `audit_logs`. `project_versions` must have a unique `(project_id, version_number)` constraint and JSONB `content` column. `saveVersion` must lock the project row, increment `current_version`, insert the immutable version, and update the project inside one transaction. The test Compose file must define isolated PostgreSQL, Redis, and MinIO services so later integration tasks reuse one environment.

```ts
export async function saveVersion(projectId: string, content: NewsContent, actor: "human" | "ai") {
  return db.transaction(async (tx) => {
    const [project] = await tx.select().from(projects).where(eq(projects.id, projectId)).for("update");
    if (!project) throw new Error("PROJECT_NOT_FOUND");
    const versionNumber = project.currentVersion + 1;
    const [version] = await tx.insert(projectVersions).values({ projectId, versionNumber, content, actor }).returning();
    await tx.update(projects).set({ currentVersion: versionNumber, updatedAt: new Date() }).where(eq(projects.id, projectId));
    return version;
  });
}
```

- [ ] **Step 4: Generate migrations and run integration test**

Run: `npm run db:generate && npm run db:migrate && npx vitest run tests/integration/project-repository.test.ts`  
Expected: migration succeeds and test PASS.

- [ ] **Step 5: Commit**

```powershell
git add news-visual-generator/src/db news-visual-generator/drizzle.config.ts news-visual-generator/drizzle news-visual-generator/tests/integration
git commit -m "feat: persist projects and immutable versions"
```

### Task 4: Implement design tokens and three templates

**Files:**
- Create: `news-visual-generator/src/templates/tokens.ts`
- Create: `news-visual-generator/src/templates/types.ts`
- Create: `news-visual-generator/src/templates/cover.tsx`
- Create: `news-visual-generator/src/templates/secondary-cover.tsx`
- Create: `news-visual-generator/src/templates/article-card.tsx`
- Create: `news-visual-generator/src/templates/registry.ts`
- Test: `news-visual-generator/tests/unit/template-registry.test.tsx`

- [ ] **Step 1: Write failing registry tests**

```tsx
it("registers every approved preset", () => {
  expect(Object.keys(templateRegistry)).toEqual(["wechat-cover", "wechat-secondary", "article-card"]);
  expect(templateRegistry["wechat-cover"].size).toEqual({ width: 900, height: 383 });
  expect(templateRegistry["wechat-secondary"].size).toEqual({ width: 500, height: 500 });
  expect(templateRegistry["article-card"].size).toEqual({ width: 1080, height: 1440 });
});
```

- [ ] **Step 2: Run and verify failure**

Run: `npx vitest run tests/unit/template-registry.test.tsx`  
Expected: FAIL because the registry does not exist.

- [ ] **Step 3: Implement fixed token and template contracts**

```ts
export const defaultTheme = {
  paper: "#ede8dd", ink: "#171715", accent: "#ee4433",
  titleFont: '"Noto Serif SC", "Songti SC", serif',
  bodyFont: '"Noto Sans SC", "Microsoft YaHei", sans-serif'
} as const;
```

Each component receives only `{ content, imageUrl, theme, size }`. Templates must use semantic regions, preserve image aspect ratio with `object-fit: cover`, and include `data-overflow-check` on text regions. Do not add free-positioned user layers.

- [ ] **Step 4: Run template tests and build**

Run: `npx vitest run tests/unit/template-registry.test.tsx && npm run build`  
Expected: PASS and build exits 0.

- [ ] **Step 5: Commit**

```powershell
git add news-visual-generator/src/templates news-visual-generator/tests/unit/template-registry.test.tsx
git commit -m "feat: add editorial news templates"
```

### Task 5: Add deterministic overflow checks

**Files:**
- Create: `news-visual-generator/src/render/overflow.ts`
- Create: `news-visual-generator/src/app/internal/render/[projectId]/page.tsx`
- Test: `news-visual-generator/tests/unit/overflow.test.ts`

- [ ] **Step 1: Write a failing overflow result test**

```ts
it("reports overflowing field names", () => {
  const nodes = [{ field: "title", scrollWidth: 301, clientWidth: 300, scrollHeight: 80, clientHeight: 80 }];
  expect(findOverflowingFields(nodes)).toEqual(["title"]);
});
```

- [ ] **Step 2: Verify failure**

Run: `npx vitest run tests/unit/overflow.test.ts`  
Expected: FAIL with missing `findOverflowingFields`.

- [ ] **Step 3: Implement geometry checks**

```ts
export type BoxMetrics = { field: string; scrollWidth: number; clientWidth: number; scrollHeight: number; clientHeight: number };
export const findOverflowingFields = (nodes: BoxMetrics[]) => nodes
  .filter((node) => node.scrollWidth > node.clientWidth || node.scrollHeight > node.clientHeight)
  .map((node) => node.field);
```

The internal render page must set `document.documentElement.dataset.ready = "true"` only after fonts and the main image finish loading.

- [ ] **Step 4: Run tests**

Run: `npx vitest run tests/unit/overflow.test.ts`  
Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add news-visual-generator/src/render news-visual-generator/src/app/internal news-visual-generator/tests/unit/overflow.test.ts
git commit -m "feat: detect template text overflow"
```

### Task 6: Secure asset import, upload, and storage

**Files:**
- Create: `news-visual-generator/src/assets/remote-url.ts`
- Create: `news-visual-generator/src/assets/image-validation.ts`
- Create: `news-visual-generator/src/assets/storage.ts`
- Create: `news-visual-generator/src/app/api/v1/projects/[id]/assets/upload/route.ts`
- Test: `news-visual-generator/tests/unit/remote-url.test.ts`
- Test: `news-visual-generator/tests/integration/assets.test.ts`

- [ ] **Step 1: Write SSRF and invalid-image tests**

```ts
it.each(["http://127.0.0.1/a.png", "http://169.254.169.254/latest/meta-data", "http://10.0.0.2/a.png"])("blocks private URL %s", async (url) => {
  await expect(assertSafeRemoteUrl(url, resolver)).rejects.toThrow("REMOTE_URL_BLOCKED");
});
```

- [ ] **Step 2: Run and verify failure**

Run: `npx vitest run tests/unit/remote-url.test.ts tests/integration/assets.test.ts`  
Expected: FAIL because asset services do not exist.

- [ ] **Step 3: Implement security and normalization**

Resolve every hostname before download; reject loopback, private, link-local, multicast, and IPv6 local addresses. Limit redirects to three and revalidate each target. Stream at most 15 MB, use Sharp metadata to reject images over 40 megapixels, auto-rotate, convert the normalized master to WebP, and store by SHA-256 content hash.

```ts
export const IMAGE_LIMITS = { bytes: 15 * 1024 * 1024, pixels: 40_000_000, redirects: 3 } as const;
```

- [ ] **Step 4: Run tests**

Run: `npx vitest run tests/unit/remote-url.test.ts tests/integration/assets.test.ts`  
Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add news-visual-generator/src/assets news-visual-generator/src/app/api/v1/projects news-visual-generator/tests
git commit -m "feat: add secure image asset pipeline"
```

### Task 7: Add text AI and image AI provider adapters

**Files:**
- Create: `news-visual-generator/src/ai/types.ts`
- Create: `news-visual-generator/src/ai/openai-compatible-text.ts`
- Create: `news-visual-generator/src/ai/image-provider.ts`
- Create: `news-visual-generator/src/ai/prompts/news-prepare.ts`
- Test: `news-visual-generator/tests/unit/ai-provider.test.ts`

- [ ] **Step 1: Write a failing structured-output test**

```ts
it("rejects model output that changes source metadata", async () => {
  const provider: TextProvider = {
    prepareNews: async () => ({ ...validContent, sourceUrl: "https://invented.example" })
  };
  await expect(prepareNews(provider, rawArticle)).rejects.toThrow("SOURCE_METADATA_CHANGED");
});
```

- [ ] **Step 2: Run and verify failure**

Run: `npx vitest run tests/unit/ai-provider.test.ts`  
Expected: FAIL with missing provider modules.

- [ ] **Step 3: Implement provider-neutral contracts**

```ts
export interface TextProvider {
  prepareNews(input: { rawText: string; sourceName: string; sourceUrl: string; publishedAt: string }): Promise<unknown>;
}
export interface ImageProvider {
  generateEditorialImage(input: { title: string; summary: string; avoid: string[] }): Promise<{ bytes: Uint8Array; mime: string }>;
}
```

Validate output with `NewsContentSchema`, overwrite source metadata from trusted input, and reject non-identical returned metadata. The image prompt must prohibit text, logos, documentary claims, and real-person likenesses.

- [ ] **Step 4: Run tests**

Run: `npx vitest run tests/unit/ai-provider.test.ts`  
Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add news-visual-generator/src/ai news-visual-generator/tests/unit/ai-provider.test.ts
git commit -m "feat: add configurable AI providers"
```

### Task 8: Implement BullMQ jobs and Playwright rendering

**Files:**
- Create: `news-visual-generator/src/queue/connection.ts`
- Create: `news-visual-generator/src/queue/render-queue.ts`
- Create: `news-visual-generator/src/render/playwright-renderer.ts`
- Create: `news-visual-generator/src/worker/index.ts`
- Create: `news-visual-generator/tests/helpers/jobs.ts`
- Test: `news-visual-generator/tests/integration/render-worker.test.ts`

- [ ] **Step 1: Write a failing render-job test**

```ts
it("renders all selected presets and records exports", async () => {
  const job = await enqueueRender({ projectId, versionId, presets: ["wechat-cover", "article-card"], idempotencyKey: "render-1" });
  const result = await waitForJob(job.id);
  expect(result.exports.map((item) => item.preset)).toEqual(["wechat-cover", "article-card"]);
  expect(result.overflowFields).toEqual([]);
});
```

- [ ] **Step 2: Start dependencies and verify failure**

Run: `docker compose -f deploy/local/compose.test.yml up -d && npx vitest run tests/integration/render-worker.test.ts`  
Expected: FAIL because queue and worker are missing.

- [ ] **Step 3: Implement idempotent jobs and renderer**

Use BullMQ `jobId` derived from the idempotency key. The worker loads the approved immutable version, opens the internal render URL, waits for `data-ready=true`, checks overflow, captures the exact template element, uploads PNG/WebP, and records exports in one transaction. Configure `attempts: 3` with exponential backoff and worker concurrency `2` by default.

```ts
export const renderJobOptions = { attempts: 3, backoff: { type: "exponential", delay: 2_000 }, removeOnComplete: 100, removeOnFail: 500 } as const;
```

- [ ] **Step 4: Run integration test**

Run: `npx vitest run tests/integration/render-worker.test.ts`  
Expected: PASS and MinIO contains two output objects.

- [ ] **Step 5: Commit**

```powershell
git add news-visual-generator/src/queue news-visual-generator/src/render news-visual-generator/src/worker news-visual-generator/tests/integration/render-worker.test.ts
git commit -m "feat: render approved projects in background"
```

### Task 9: Implement authenticated REST API

**Files:**
- Create: `news-visual-generator/src/auth/api-key.ts`
- Create: `news-visual-generator/src/http/errors.ts`
- Create: `news-visual-generator/src/app/api/v1/projects/route.ts`
- Create: `news-visual-generator/src/app/api/v1/projects/[id]/route.ts`
- Create: `news-visual-generator/src/app/api/v1/projects/[id]/approve/route.ts`
- Create: `news-visual-generator/src/app/api/v1/projects/[id]/render/route.ts`
- Create: `news-visual-generator/src/app/api/v1/jobs/[id]/route.ts`
- Test: `news-visual-generator/tests/integration/projects-api.test.ts`

- [ ] **Step 1: Write failing auth, approval, and idempotency tests**

```ts
it("rejects render before human approval", async () => {
  const response = await api.post(`/api/v1/projects/${projectId}/render`, { presets: ["wechat-cover"] }, validApiKey);
  expect(response.status).toBe(409);
  expect(response.body.code).toBe("PROJECT_NOT_APPROVED");
});
```

- [ ] **Step 2: Run and verify failure**

Run: `npx vitest run tests/integration/projects-api.test.ts`  
Expected: FAIL because API routes do not exist.

- [ ] **Step 3: Implement API contracts**

Hash keys with SHA-256 plus a server-side pepper. Require Bearer authentication for `/api/v1/**`. Require an administrator session, not an API Key, for the approve route. Return `{ error: { code, message, requestId } }` consistently. Return `202` and `{ jobId, statusUrl }` for AI and render jobs.

- [ ] **Step 4: Run tests**

Run: `npx vitest run tests/integration/projects-api.test.ts`  
Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add news-visual-generator/src/auth news-visual-generator/src/http news-visual-generator/src/app/api news-visual-generator/tests/integration/projects-api.test.ts
git commit -m "feat: expose authenticated project API"
```

### Task 10: Build the three-column editor

**Files:**
- Create: `news-visual-generator/src/app/projects/[id]/page.tsx`
- Create: `news-visual-generator/src/components/editor/content-panel.tsx`
- Create: `news-visual-generator/src/components/editor/canvas.tsx`
- Create: `news-visual-generator/src/components/editor/asset-panel.tsx`
- Create: `news-visual-generator/src/components/editor/top-bar.tsx`
- Create: `news-visual-generator/src/components/editor/editor.tsx`
- Create: `news-visual-generator/src/app/globals.css`
- Test: `news-visual-generator/tests/unit/editor.test.tsx`

- [ ] **Step 1: Write a failing interaction test**

```tsx
it("preserves human edits when switching presets", async () => {
  render(<Editor initialProject={projectFixture} />);
  await user.clear(screen.getByLabelText("标题"));
  await user.type(screen.getByLabelText("标题"), "人工修改标题");
  await user.click(screen.getByRole("button", { name: "正文卡片" }));
  expect(screen.getByLabelText("标题")).toHaveValue("人工修改标题");
});
```

- [ ] **Step 2: Run and verify failure**

Run: `npx vitest run tests/unit/editor.test.tsx`  
Expected: FAIL because editor components do not exist.

- [ ] **Step 3: Implement the approved editor layout**

Use a 310px left content panel, flexible canvas, and 300px right asset/style panel. Preserve the approved warm-paper/ink/red visual language. Keep content state in one reducer keyed by project version; preset changes must never replace edited content. Display overflow failures next to the offending field and disable formal export until resolved.

- [ ] **Step 4: Run UI tests and build**

Run: `npx vitest run tests/unit/editor.test.tsx && npm run build`  
Expected: PASS and build exits 0.

- [ ] **Step 5: Commit**

```powershell
git add news-visual-generator/src/app news-visual-generator/src/components news-visual-generator/tests/unit/editor.test.tsx
git commit -m "feat: add news visual editor"
```

### Task 11: Add Docker Desktop stack and health checks

**Files:**
- Create: `news-visual-generator/Dockerfile`
- Create: `news-visual-generator/.dockerignore`
- Create: `news-visual-generator/.env.example`
- Create: `news-visual-generator/deploy/local/compose.yml`
- Modify: `news-visual-generator/deploy/local/compose.test.yml`
- Create: `news-visual-generator/src/app/api/health/route.ts`
- Test: `news-visual-generator/tests/integration/health.test.ts`

- [ ] **Step 1: Write a failing health test**

```ts
it("reports dependency readiness", async () => {
  const result = await getHealth();
  expect(result).toEqual({ status: "ok", postgres: "ok", redis: "ok", storage: "ok" });
});
```

- [ ] **Step 2: Verify failure**

Run: `npx vitest run tests/integration/health.test.ts`  
Expected: FAIL because health service does not exist.

- [ ] **Step 3: Implement images and Compose services**

Use a multi-stage Node 22 Bookworm image. Install Playwright Chromium and its OS dependencies in the runtime stage. Compose must define `web`, `worker`, `postgres`, `redis`, and `minio`, use named volumes, health checks, and an internal network. Expose only Web and MinIO console on localhost for development.

```yaml
services:
  web:
    build: ../..
    command: npm run start
    ports: ["127.0.0.1:3000:3000"]
  worker:
    build: ../..
    command: npm run worker
  postgres:
    image: postgres:17-alpine
  redis:
    image: redis:7-alpine
  minio:
    image: minio/minio
    command: server /data --console-address :9001
```

- [ ] **Step 4: Build and verify the stack**

Run:

```powershell
docker compose -f deploy/local/compose.yml --env-file .env up -d --build
docker compose -f deploy/local/compose.yml ps
curl.exe -f http://127.0.0.1:3000/api/health
```

Expected: all services healthy and endpoint returns `{"status":"ok","postgres":"ok","redis":"ok","storage":"ok"}`.

- [ ] **Step 5: Commit**

```powershell
git add news-visual-generator/Dockerfile news-visual-generator/.dockerignore news-visual-generator/.env.example news-visual-generator/deploy news-visual-generator/src/app/api/health news-visual-generator/tests/integration/health.test.ts
git commit -m "ops: add local Docker Desktop stack"
```

### Task 12: Verify complete reviewed-export flow

**Files:**
- Create: `news-visual-generator/tests/e2e/reviewed-export.spec.ts`
- Create: `news-visual-generator/tests/visual/template-baselines.spec.ts`
- Create: `news-visual-generator/scripts/verify-local.ps1`
- Create: `news-visual-generator/README.md`

- [ ] **Step 1: Write failing end-to-end scenario**

```ts
test("human review gates formal exports", async ({ page }) => {
  const projectId = await createDraftViaApi();
  await page.goto(`/projects/${projectId}`);
  await page.getByLabel("标题").fill("平台正在重新定义 AI 购物入口");
  await expect(page.getByRole("button", { name: "正式导出" })).toBeDisabled();
  await page.getByRole("button", { name: "提交审核" }).click();
  await page.getByRole("button", { name: "人工批准" }).click();
  await expect(page.getByRole("button", { name: "正式导出" })).toBeEnabled();
});
```

- [ ] **Step 2: Run and verify failure**

Run: `npx playwright test tests/e2e/reviewed-export.spec.ts`  
Expected: FAIL until all flow wiring is complete.

- [ ] **Step 3: Wire missing flow edges and document operation**

The verification script must run typecheck, unit tests, integration tests, build, Docker Compose health, one approved render, and file-dimension checks for 900×383, 500×500, and 1080×1440.

```powershell
npm run typecheck
npm run test -- --run
npm run build
docker compose -f deploy/local/compose.yml up -d --build
curl.exe -f http://127.0.0.1:3000/api/health
npm run test:e2e
```

- [ ] **Step 4: Run final local verification**

Run: `powershell -ExecutionPolicy Bypass -File scripts/verify-local.ps1`  
Expected: every command exits 0, three correctly sized output files are present, and no overflow is reported.

- [ ] **Step 5: Commit**

```powershell
git add news-visual-generator/tests news-visual-generator/scripts news-visual-generator/README.md
git commit -m "test: verify reviewed visual export flow"
```
