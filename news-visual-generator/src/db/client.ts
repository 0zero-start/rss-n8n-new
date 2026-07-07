import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

export type Database = {
  db: PostgresJsDatabase<typeof schema>;
  client: postgres.Sql;
};

let singleton: Database | null = null;

export function createDatabase(
  databaseUrl =
    process.env.DATABASE_URL ??
    "postgres://postgres:postgres@127.0.0.1:55432/news_visual_test"
): Database {
  const client = postgres(databaseUrl, { max: 1 });
  return {
    db: drizzle(client, { schema }),
    client
  };
}

export async function closeDatabase(database: Database): Promise<void> {
  await database.client.end({ timeout: 5 });
}

export function getDatabase(): Database {
  singleton ??= createDatabase();
  return singleton;
}
