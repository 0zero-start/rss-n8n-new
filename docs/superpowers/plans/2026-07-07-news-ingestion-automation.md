# News Ingestion Automation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a source registry and n8n workflows that collect, normalize, deduplicate, score, and submit reviewed news candidates to the visual generator.

**Architecture:** Source and article state live behind the application REST API; n8n orchestrates RSS/API polling and calls application endpoints instead of writing PostgreSQL directly. RSSHub and changedetection.io are optional connectors, while deterministic filtering always runs before AI scoring.

**Tech Stack:** Next.js REST API, PostgreSQL/Drizzle, n8n, RSSHub, changedetection.io, Zod, Vitest, Docker Compose.

---

### Task 1: Add source, article, and event-cluster schemas

**Files:**
- Modify: `news-visual-generator/src/db/schema.ts`
- Create: `news-visual-generator/src/domain/source.ts`
- Create: `news-visual-generator/src/domain/article.ts`
- Test: `news-visual-generator/tests/unit/source.test.ts`

- [ ] **Step 1: Write failing source validation tests**

```ts
it("requires B-level sources to be treated as leads", () => {
  const source = SourceSchema.parse({ name: "社区线索", type: "rss", url: "https://example.com/feed", trustLevel: "B", priority: 30, fetchIntervalSeconds: 3600 });
  expect(source.canBePrimaryEvidence).toBe(false);
});
```

- [ ] **Step 2: Run and verify failure**

Run: `npx vitest run tests/unit/source.test.ts`  
Expected: FAIL because source schema is absent.

- [ ] **Step 3: Implement domain and tables**

Define `sources`, `articles`, `event_clusters`, and `event_cluster_articles`. Use unique constraints on normalized article URL and `(source_id, external_id)`. Derive `canBePrimaryEvidence` as `trustLevel !== "B"`.

- [ ] **Step 4: Migrate and test**

Run: `npm run db:generate && npm run db:migrate && npx vitest run tests/unit/source.test.ts`  
Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add news-visual-generator/src/domain news-visual-generator/src/db news-visual-generator/tests/unit/source.test.ts
git commit -m "feat: model news sources and articles"
```

### Task 2: Implement normalized ingestion API

**Files:**
- Create: `news-visual-generator/src/ingestion/normalize-url.ts`
- Create: `news-visual-generator/src/ingestion/article-service.ts`
- Create: `news-visual-generator/src/app/api/v1/ingest/articles/route.ts`
- Test: `news-visual-generator/tests/integration/ingest-api.test.ts`

- [ ] **Step 1: Write failing duplicate-ingestion test**

```ts
it("returns the existing article for tracking-only URL differences", async () => {
  const first = await ingest({ ...article, url: "https://example.com/post?utm_source=rss" });
  const second = await ingest({ ...article, url: "https://example.com/post" });
  expect(second.id).toBe(first.id);
  expect(second.created).toBe(false);
});
```

- [ ] **Step 2: Verify failure**

Run: `npx vitest run tests/integration/ingest-api.test.ts`  
Expected: FAIL because route is missing.

- [ ] **Step 3: Implement normalization and upsert**

Lowercase hostname, remove fragments and known tracking parameters, sort remaining query parameters, preserve meaningful paths, and hash normalized title plus normalized body. Return `201` for a new article and `200` for an existing record.

- [ ] **Step 4: Run test**

Run: `npx vitest run tests/integration/ingest-api.test.ts`  
Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add news-visual-generator/src/ingestion news-visual-generator/src/app/api/v1/ingest news-visual-generator/tests/integration/ingest-api.test.ts
git commit -m "feat: ingest normalized news articles"
```

### Task 3: Add deterministic deduplication and clustering

**Files:**
- Create: `news-visual-generator/src/ingestion/deduplicate.ts`
- Create: `news-visual-generator/src/ingestion/cluster.ts`
- Test: `news-visual-generator/tests/unit/deduplicate.test.ts`

- [ ] **Step 1: Write failing exact and near-duplicate tests**

```ts
it("groups matching body hashes before semantic scoring", () => {
  expect(groupExactDuplicates([{ id: "a", bodyHash: "x" }, { id: "b", bodyHash: "x" }])).toEqual([["a", "b"]]);
});
```

- [ ] **Step 2: Verify failure**

Run: `npx vitest run tests/unit/deduplicate.test.ts`  
Expected: FAIL.

- [ ] **Step 3: Implement deterministic passes**

Apply normalized URL, external ID, normalized-title hash, and body hash in that order. Only unresolved records proceed to token-set similarity clustering. Store the selected primary article by highest trust level, then earliest original publication time.

- [ ] **Step 4: Run test**

Run: `npx vitest run tests/unit/deduplicate.test.ts`  
Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add news-visual-generator/src/ingestion news-visual-generator/tests/unit/deduplicate.test.ts
git commit -m "feat: deduplicate and cluster news events"
```

### Task 4: Add AI candidate scoring with hard evidence rules

**Files:**
- Create: `news-visual-generator/src/ingestion/score-candidate.ts`
- Create: `news-visual-generator/src/ai/prompts/score-candidate.ts`
- Test: `news-visual-generator/tests/unit/score-candidate.test.ts`

- [ ] **Step 1: Write failing evidence test**

```ts
it("marks a B-only event for verification regardless of model score", async () => {
  const result = await scoreCandidate(bLevelCluster, fakeScore(95));
  expect(result.needsVerification).toBe(true);
  expect(result.publishable).toBe(false);
});
```

- [ ] **Step 2: Verify failure**

Run: `npx vitest run tests/unit/score-candidate.test.ts`  
Expected: FAIL.

- [ ] **Step 3: Implement scoring contract**

Return relevance `0..100`, importance `0..100`, topics, reason, and `needsVerification`. Enforce application rules after model output: B-only clusters cannot be publishable, stale articles beyond configured age are rejected, and source metadata is immutable.

- [ ] **Step 4: Run test**

Run: `npx vitest run tests/unit/score-candidate.test.ts`  
Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add news-visual-generator/src/ingestion news-visual-generator/src/ai/prompts news-visual-generator/tests/unit/score-candidate.test.ts
git commit -m "feat: score news candidates safely"
```

### Task 5: Add candidate review and project-creation API

**Files:**
- Create: `news-visual-generator/src/app/api/v1/candidates/route.ts`
- Create: `news-visual-generator/src/app/api/v1/candidates/[id]/create-project/route.ts`
- Test: `news-visual-generator/tests/integration/candidates-api.test.ts`

- [ ] **Step 1: Write failing review-gate test**

```ts
it("requires a human selection before project creation", async () => {
  const response = await createProjectFromCandidate(unreviewedCandidateId, apiKey);
  expect(response.status).toBe(409);
  expect(response.body.error.code).toBe("CANDIDATE_NOT_SELECTED");
});
```

- [ ] **Step 2: Verify failure**

Run: `npx vitest run tests/integration/candidates-api.test.ts`  
Expected: FAIL.

- [ ] **Step 3: Implement candidate state and idempotent project creation**

Candidate states are `new`, `selected`, `ignored`, `needs_verification`, and `project_created`. `create-project` accepts `Idempotency-Key`, copies trusted source metadata, and creates one draft project.

- [ ] **Step 4: Run test**

Run: `npx vitest run tests/integration/candidates-api.test.ts`  
Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add news-visual-generator/src/app/api/v1/candidates news-visual-generator/tests/integration/candidates-api.test.ts
git commit -m "feat: review candidates before visual production"
```

### Task 6: Add n8n, RSSHub, and changedetection services

**Files:**
- Modify: `news-visual-generator/deploy/local/compose.yml`
- Create: `news-visual-generator/automation/n8n/.env.example`
- Create: `news-visual-generator/automation/n8n/workflows/source-scheduler.json`
- Create: `news-visual-generator/automation/n8n/workflows/rss-ingest.json`
- Create: `news-visual-generator/automation/n8n/workflows/candidate-review.json`
- Create: `news-visual-generator/automation/n8n/workflows/create-visual-project.json`
- Create: `news-visual-generator/scripts/validate-workflows.mjs`

- [ ] **Step 1: Add a failing workflow contract check**

Create `scripts/validate-workflows.mjs` that loads every JSON file and fails unless each workflow has a name, active flag, nodes array, connections object, and no credential secrets.

- [ ] **Step 2: Run and verify failure**

Run: `node scripts/validate-workflows.mjs`  
Expected: FAIL because workflows are absent.

- [ ] **Step 3: Create explicit workflows**

`source-scheduler` runs every 30 minutes. `rss-ingest` reads each enabled source, maps canonical fields, and calls `/api/v1/ingest/articles` with an idempotency key. `candidate-review` sends a review link through a configurable webhook target. `create-visual-project` calls the reviewed candidate endpoint. Credentials must be referenced by n8n credential IDs, never embedded.

- [ ] **Step 4: Start and validate automation services**

Run:

```powershell
node scripts/validate-workflows.mjs
docker compose -f deploy/local/compose.yml up -d n8n rsshub changedetection
docker compose -f deploy/local/compose.yml ps
```

Expected: validation exits 0 and all three services are healthy.

- [ ] **Step 5: Commit**

```powershell
git add news-visual-generator/automation news-visual-generator/deploy/local/compose.yml news-visual-generator/scripts/validate-workflows.mjs
git commit -m "feat: add news ingestion automation stack"
```

### Task 7: Verify one complete RSS-to-draft flow

**Files:**
- Create: `news-visual-generator/tests/e2e/rss-to-draft.spec.ts`
- Create: `news-visual-generator/automation/fixtures/sample-feed.xml`
- Modify: `news-visual-generator/scripts/verify-local.ps1`

- [ ] **Step 1: Write the failing end-to-end test**

The test serves `sample-feed.xml`, triggers the n8n workflow, asserts one normalized article and candidate, marks it selected through an administrator session, runs project creation twice with the same idempotency key, and asserts exactly one project exists.

- [ ] **Step 2: Run and verify failure**

Run: `npx playwright test tests/e2e/rss-to-draft.spec.ts`  
Expected: FAIL until workflows and callbacks are fully wired.

- [ ] **Step 3: Fix only missing integration edges**

Configure local callback URLs using Docker service names, import workflows through n8n CLI, and seed one S-level sample source. Do not add production credentials.

- [ ] **Step 4: Run complete local verification**

Run: `powershell -ExecutionPolicy Bypass -File scripts/verify-local.ps1 -IncludeAutomation`  
Expected: fixture becomes one candidate and one pending-review visual project.

- [ ] **Step 5: Commit**

```powershell
git add news-visual-generator/tests/e2e news-visual-generator/automation/fixtures news-visual-generator/scripts/verify-local.ps1
git commit -m "test: verify RSS to visual draft flow"
```
