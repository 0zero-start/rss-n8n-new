$ErrorActionPreference = "Stop"

npm run typecheck
npm run test -- --run
npm run build

docker compose -f deploy/local/compose.yml up -d --build

$health = Invoke-RestMethod -Uri "http://127.0.0.1:3000/api/health"
if ($health.status -ne "ok" -or $health.postgres -ne "ok" -or $health.redis -ne "ok" -or $health.storage -ne "ok") {
  throw "Health check failed: $($health | ConvertTo-Json -Compress)"
}

npm run test:e2e
