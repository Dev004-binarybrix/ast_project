import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

type StockDb = NodePgDatabase<typeof schema>;

const globalForDb = globalThis as unknown as {
  astPool?: Pool;
  astDb?: StockDb;
};

function readEnv(name: string) {
  return process.env[name]?.trim();
}

export function databaseUrl() {
  const url = readEnv("DATABASE_URL") || readEnv("POSTGRES_URL") || readEnv("DATABASE_URL_UNPOOLED");
  if (!url) {
    throw new Error("DATABASE_URL is not set. Point it at the PostgreSQL stock database.");
  }
  return url;
}

function poolConfig() {
  const connectionString = databaseUrl();
  const hosted = /sslmode=require|neon\.tech/i.test(connectionString);
  return {
    connectionString,
    ssl: hosted ? { rejectUnauthorized: true } : undefined,
    max: process.env.VERCEL ? 1 : 10,
  };
}

export function getPool() {
  if (!globalForDb.astPool) {
    globalForDb.astPool = new Pool(poolConfig());
  }
  return globalForDb.astPool;
}

export function getDb() {
  if (!globalForDb.astDb) {
    globalForDb.astDb = drizzle(getPool(), { schema });
  }
  return globalForDb.astDb;
}

export { schema };
