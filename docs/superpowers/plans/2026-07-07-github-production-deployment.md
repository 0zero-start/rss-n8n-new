# GitHub and Production Deployment Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Publish the locally verified project to the user's GitHub repository and deploy the same tested Docker stack safely on a Linux server.

**Architecture:** GitHub stores source, migration, workflow, and deployment configuration but no secrets or runtime data. GitHub Actions verifies every push, while the server pulls a tagged commit, runs migrations and health checks, and exposes only Caddy on ports 80/443.

**Tech Stack:** Git, GitHub CLI, GitHub Actions, Docker Compose, Caddy, PostgreSQL backup tools, MinIO client, PowerShell and POSIX shell scripts.

---

### Task 1: Normalize Git metadata and repository hygiene

**Files:**
- Modify: `.gitignore`
- Create: `.gitattributes`
- Create: `SECURITY.md`
- Create: `docs/development.md`
- Create: `news-visual-generator/scripts/check-repository.mjs`

- [ ] **Step 1: Add a failing secret scan fixture check**

Create `news-visual-generator/scripts/check-repository.mjs` that fails on tracked `.env` files, PEM private keys, common API-key assignments, generated output, and database dumps.

- [ ] **Step 2: Run and verify current repository**

Run: `node news-visual-generator/scripts/check-repository.mjs`  
Expected: either PASS or a precise list of tracked violations; remove violations before continuing without deleting user files.

- [ ] **Step 3: Add line-ending and security policy**

```gitattributes
* text=auto
*.sh text eol=lf
*.ps1 text eol=crlf
*.png binary
*.webp binary
```

Document private vulnerability reporting and explicitly prohibit committing production credentials.

- [ ] **Step 4: Run repository check**

Run: `node news-visual-generator/scripts/check-repository.mjs && git diff --check`  
Expected: both exit 0.

- [ ] **Step 5: Commit**

```powershell
git add .gitignore .gitattributes SECURITY.md docs/development.md news-visual-generator/scripts/check-repository.mjs
git commit -m "chore: harden repository metadata"
```

### Task 2: Add GitHub Actions verification

**Files:**
- Create: `.github/workflows/ci.yml`
- Create: `.github/dependabot.yml`

- [ ] **Step 1: Validate workflow syntax locally**

Run: `npx --yes yaml-lint .github/workflows/ci.yml`  
Expected: FAIL because workflow is absent.

- [ ] **Step 2: Add CI jobs**

CI must use Node 22, cache npm, start PostgreSQL/Redis/MinIO service containers, run `npm ci`, typecheck, unit/integration tests, Next.js build, workflow JSON validation, and repository secret scan. Do not run live AI calls.

```yaml
name: ci
on: [push, pull_request]
jobs:
  verify:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: news-visual-generator
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22, cache: npm, cache-dependency-path: news-visual-generator/package-lock.json }
      - run: npm ci
      - run: npm run typecheck
      - run: npm run test -- --run
      - run: npm run build
```

- [ ] **Step 3: Validate workflow and local commands**

Run: `npx --yes yaml-lint .github/workflows/ci.yml; cd news-visual-generator; npm ci; npm run typecheck; npm run test -- --run; npm run build`  
Expected: every command exits 0.

- [ ] **Step 4: Commit**

```powershell
git add .github
git commit -m "ci: verify build and tests on GitHub"
```

### Task 3: Create production Compose and Caddy configuration

**Files:**
- Create: `news-visual-generator/deploy/production/compose.yml`
- Create: `news-visual-generator/deploy/production/Caddyfile`
- Create: `news-visual-generator/deploy/production/.env.example`
- Test: `news-visual-generator/deploy/production/validate.ps1`

- [ ] **Step 1: Add a failing production-config validation**

The validator must fail if PostgreSQL, Redis, MinIO, Worker, RSSHub, n8n, or changedetection publish host ports; only Caddy may publish `80:80` and `443:443`.

- [ ] **Step 2: Run and verify failure**

Run: `powershell -File news-visual-generator/deploy/production/validate.ps1`  
Expected: FAIL because production Compose is absent.

- [ ] **Step 3: Implement production isolation**

Create `frontend` and `backend` networks. Caddy and Web join `frontend`; Web and internal services join `backend`. Use named volumes and `restart: unless-stopped`. Configure Caddy with the user-provided domain, security headers, request body limits, and `reverse_proxy web:3000`.

- [ ] **Step 4: Validate rendered Compose**

Run: `docker compose -f news-visual-generator/deploy/production/compose.yml --env-file news-visual-generator/deploy/production/.env.example config; powershell -File news-visual-generator/deploy/production/validate.ps1`  
Expected: Compose config and validator both exit 0.

- [ ] **Step 5: Commit**

```powershell
git add news-visual-generator/deploy/production
git commit -m "ops: add isolated production stack"
```

### Task 4: Add backup, restore, deploy, and rollback scripts

**Files:**
- Create: `news-visual-generator/scripts/server/backup.sh`
- Create: `news-visual-generator/scripts/server/restore-check.sh`
- Create: `news-visual-generator/scripts/server/deploy.sh`
- Create: `news-visual-generator/scripts/server/rollback.sh`
- Create: `news-visual-generator/docs/server-deployment.md`

- [ ] **Step 1: Run shell syntax checks before files exist**

Run: `bash -n news-visual-generator/scripts/server/*.sh`  
Expected: FAIL because scripts are absent.

- [ ] **Step 2: Implement safe scripts**

`backup.sh` creates a timestamped PostgreSQL dump and mirrors MinIO objects. `deploy.sh` requires a Git commit or tag, runs backup, fetches without destructive reset, checks out the requested revision, builds, migrates, starts services, and verifies `/api/health`. `rollback.sh` takes an explicit previous revision and never deletes volumes. `restore-check.sh` restores into isolated temporary database and bucket names.

- [ ] **Step 3: Validate syntax and ShellCheck**

Run: `bash -n news-visual-generator/scripts/server/*.sh && docker run --rm -v "$PWD:/mnt" koalaman/shellcheck:stable /mnt/news-visual-generator/scripts/server/*.sh`  
Expected: no syntax or ShellCheck errors.

- [ ] **Step 4: Commit**

```powershell
git add news-visual-generator/scripts/server news-visual-generator/docs/server-deployment.md
git commit -m "ops: add backup and deployment scripts"
```

### Task 5: Push to the user's GitHub repository

**Files:**
- Modify: Git remote configuration only

- [ ] **Step 1: Obtain explicit repository coordinates**

Required inputs from the user: GitHub repository URL or owner/name, desired visibility if creating it, and confirmation of the branch name. Do not create or overwrite a repository without these values.

Set the confirmed value for the remaining commands:

```powershell
$env:REPOSITORY_URL = "https://github.com/confirmed-owner/confirmed-repository.git"
```

- [ ] **Step 2: Authenticate interactively**

Run: `gh auth login`  
Expected: `gh auth status` reports the intended GitHub account.

- [ ] **Step 3: Rename branch and attach remote safely**

Run:

```powershell
git branch -M main
git remote add origin $env:REPOSITORY_URL
git remote -v
git ls-remote origin
```

Expected: origin matches the confirmed repository and remote is reachable. If origin already contains unrelated history, stop and request direction.

- [ ] **Step 4: Push and verify CI**

Run: `git push -u origin main; gh run list --limit 5`  
Expected: push succeeds and the `ci` workflow passes.

### Task 6: Deploy on the user's server

**Files:**
- Create on server: `/opt/news-visual-generator/.env`
- Create on server: `/opt/news-visual-generator/backups/`

- [ ] **Step 1: Obtain explicit server coordinates**

Required inputs: SSH host, SSH user, deployment domain, repository access method, and confirmation that Docker Compose is installed. Do not change DNS or firewall rules without explicit authorization.

Set confirmed deployment values in the server shell:

```bash
export DEPLOY_SHA="the-confirmed-40-character-git-commit"
export DEPLOY_DOMAIN="the-confirmed-domain-name"
```

- [ ] **Step 2: Run read-only preflight**

Run over SSH: `docker version; docker compose version; df -h; free -h; ss -lnt`  
Expected: Docker is healthy, at least 20 GB free disk and approximately 4 GB memory are available, and ports 80/443 can be assigned or their current owner is known.

- [ ] **Step 3: Clone and configure**

Clone into `/opt/news-visual-generator`, copy `deploy/production/.env.example` to `.env`, fill secrets directly on the server, set restrictive permissions, and configure the confirmed domain. Never print secret values in command output.

- [ ] **Step 4: Deploy a pinned revision**

Run: `./news-visual-generator/scripts/server/deploy.sh "$DEPLOY_SHA"`  
Expected: migrations succeed, all containers become healthy, and local health endpoint returns `status=ok`.

- [ ] **Step 5: Verify externally**

Run: `curl -fsS "https://${DEPLOY_DOMAIN}/api/health"`  
Expected: valid TLS and healthy dependency response. Confirm internal database, Redis, MinIO, Worker, RSSHub, and n8n ports are not reachable publicly.

- [ ] **Step 6: Record deployment**

Create a Git tag for the deployed revision only after verification:

```powershell
git tag -a v0.1.0 -m "First verified deployment"
git push origin v0.1.0
```
