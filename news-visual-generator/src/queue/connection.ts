export function createRedisConnection(
  redisUrl = process.env.REDIS_URL ?? "redis://127.0.0.1:6379"
) {
  const url = new URL(redisUrl);

  return {
    db: url.pathname ? Number(url.pathname.slice(1)) || 0 : 0,
    host: url.hostname,
    maxRetriesPerRequest: null,
    port: url.port ? Number(url.port) : 6379,
    username: url.username || undefined,
    password: url.password || undefined
  };
}
