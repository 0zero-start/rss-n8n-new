# 今日信号 News Visual Generator

Dockerized Next.js editor and API for turning reviewed news content into WeChat-ready visual assets.

## Local development

```powershell
npm install
npm run test -- --run
npm run build
npm run dev
```

Open `http://127.0.0.1:3000/projects/preview`.

## Docker Desktop

```powershell
Copy-Item .env.example .env
docker compose -f deploy/local/compose.yml up -d --build
curl.exe -f http://127.0.0.1:3000/api/health
```

If Docker Hub image pulls fail, retry after network access to `registry-1.docker.io` / `auth.docker.io` is available.

## Full local verification

```powershell
powershell -ExecutionPolicy Bypass -File scripts/verify-local.ps1
```

The script runs typecheck, unit/integration tests, production build, Docker Compose startup, health check, and Playwright e2e.
