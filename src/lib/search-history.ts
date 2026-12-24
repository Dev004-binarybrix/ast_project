import { desc, eq, sql } from "drizzle-orm";
import { getDb } from "./db";
import { ensureStockSchema } from "./db/ensure";
import { searchHistory } from "./db/schema";

export async function recordSearchHistory(userId: string, query: string) {
  const trimmed = query.trim();
  if (!trimmed) return;
  await ensureStockSchema();
  const db = getDb();
  await db.insert(searchHistory).values({
    id: `hist-${crypto.randomUUID()}`,
    userId,
    query: trimmed,
    createdAt: new Date().toISOString(),
  });
  await db.execute(sql`
    DELETE FROM search_history
    WHERE user_id = ${userId}
      AND id NOT IN (
        SELECT id FROM search_history
        WHERE user_id = ${userId}
        ORDER BY created_at DESC
        LIMIT 40
      )
  `);
}

export async function listRecentSearches(userId: string) {
  await ensureStockSchema();
  const rows = await getDb()
    .select({ query: searchHistory.query })
    .from(searchHistory)
    .where(eq(searchHistory.userId, userId))
    .orderBy(desc(searchHistory.createdAt))
    .limit(40);
  const seen = new Set<string>();
  const recent: string[] = [];
  for (const row of rows) {
    const key = row.query.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    recent.push(row.query);
    if (recent.length === 20) break;
  }
  return recent;
}
