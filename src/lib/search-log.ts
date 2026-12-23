import { desc, sql } from "drizzle-orm";
import { existsSync } from "fs";
import { dataFile, readJsonFile } from "./data-file";
import { getDb } from "./db";
import { ensureStockSchema } from "./db/ensure";
import { searchLogs } from "./db/schema";
import { closestTerm, suggestionKind } from "./search";
import { getUserById } from "./users";

export type SearchLogEntry = {
  id: string;
  query: string;
  userId: string;
  userName: string;
  branch?: string;
  createdAt: string;
  suggestions: string[];
};

export type SearchLogRow = {
  query: string;
  times: number;
  lastSearched: string;
  branch: string;
  suggestion: string;
  tone: "missing" | "synonym" | "spelling" | "category";
  searches: Array<{ userName: string; createdAt: string; branch: string }>;
};

function toEntry(row: typeof searchLogs.$inferSelect): SearchLogEntry {
  return {
    id: row.id,
    query: row.query,
    userId: row.userId,
    userName: row.userName,
    branch: row.branch ?? undefined,
    createdAt: row.createdAt,
    suggestions: Array.isArray(row.suggestions) ? row.suggestions : [],
  };
}

async function seed(): Promise<SearchLogEntry[]> {
  const samples = [
    ["xenon ballast", "Emily Clarke", "u-emily"],
    ["towbar 13 pin", "Tom Fletcher", "u-tom"],
    ["adas camera", "James Wilson", "u-james"],
    ["dpf cleaner", "Charlotte Hughes", "u-charlotte"],
    ["android head unit", "Oliver Bennett", "u-oliver"],
    ["xenon ballast", "Tom Fletcher", "u-tom"],
    ["headlght washer jet", "Emily Clarke", "u-emily"],
  ] as const;
  return Promise.all(
    samples.map(async ([query, userName, userId], index) => ({
      id: `log-seed-${index}`,
      query,
      userId,
      userName,
      createdAt: new Date(Date.now() - (index + 1) * 36 * 60 * 60 * 1000).toISOString(),
      suggestions: await closestTerm(query),
    })),
  );
}

async function insertLogs(entries: SearchLogEntry[]) {
  if (!entries.length) return;
  await getDb()
    .insert(searchLogs)
    .values(
      entries.map((entry) => ({
        id: entry.id,
        query: entry.query,
        userId: entry.userId,
        userName: entry.userName,
        branch: entry.branch ?? null,
        createdAt: entry.createdAt,
        suggestions: entry.suggestions,
      })),
    )
    .onConflictDoNothing();
}

async function seedIfEmpty() {
  await ensureStockSchema();
  const [{ count }] = await getDb().select({ count: sql<number>`count(*)::int` }).from(searchLogs);
  if (count > 0) return;
  const file = dataFile("search-log.json");
  const stored = existsSync(file) ? readJsonFile<SearchLogEntry[]>(file) : null;
  await insertLogs(Array.isArray(stored) && stored.length ? stored : await seed());
}

let seeding: Promise<void> | null = null;

async function ready() {
  if (!seeding) {
    seeding = seedIfEmpty().catch((error) => {
      seeding = null;
      throw error;
    });
  }
  await seeding;
}

export async function listSearchLogs() {
  await ready();
  const rows = await getDb().select().from(searchLogs).orderBy(desc(searchLogs.createdAt));
  return rows.map(toEntry);
}

export async function logMiss(input: { query: string; userId: string; userName: string; branch?: string }) {
  const query = input.query.trim();
  if (!query) return;
  await ready();
  const recent = await listSearchLogs();
  const duplicate = recent.find(
    (entry) =>
      entry.userId === input.userId &&
      entry.query.toLowerCase() === query.toLowerCase() &&
      Date.now() - Date.parse(entry.createdAt) < 2 * 60 * 1000,
  );
  if (duplicate) return;
  await insertLogs([
    {
      id: `log-${crypto.randomUUID()}`,
      query,
      userId: input.userId,
      userName: input.userName,
      branch: input.branch,
      createdAt: new Date().toISOString(),
      suggestions: await closestTerm(query),
    },
  ]);
}

export async function reviewLogs(logs: SearchLogEntry[]) {
  const counts = new Map<string, { query: string; count: number; suggestions: string[] }>();
  for (const entry of logs) {
    const key = entry.query.trim().toLowerCase();
    const current = counts.get(key);
    if (current) current.count += 1;
    else counts.set(key, { query: entry.query.trim(), count: 1, suggestions: entry.suggestions });
  }
  const gaps = (
    await Promise.all(
      [...counts.values()].map(async (gap) => ({ ...gap, suggestions: await closestTerm(gap.query) })),
    )
  ).sort((a, b) => b.count - a.count || a.query.localeCompare(b.query));
  const synonyms = gaps
    .filter((gap) => gap.suggestions.length > 0)
    .slice(0, 4)
    .map((gap) => ({ from: gap.query, to: gap.suggestions[0] }));
  const repeated = gaps.filter((gap) => gap.count > 1);
  const repeatedText =
    repeated.length === 0
      ? "None of them has been repeated yet."
      : repeated.length === 1
        ? "1 of those phrases has been tried more than once."
        : `${repeated.length} of those phrases have been tried more than once.`;
  const summary = gaps.length
    ? `${logs.length} no-result ${logs.length === 1 ? "search has" : "searches have"} been logged, covering ${gaps.length} distinct ${gaps.length === 1 ? "phrase" : "phrases"}. ${repeatedText} Review the closest catalogue terms before adding a synonym or a new line.`
    : "No empty searches have been logged yet. When a search matches nothing, it will appear here with the closest catalogue terms.";
  return { summary, gaps: gaps.slice(0, 6), synonyms, unique: gaps.length, total: logs.length };
}

const SEED_BRANCHES: Record<string, string> = {
  "u-emily": "Kingswinford",
  "u-tom": "Highgate",
  "u-james": "Halesowen",
  "u-charlotte": "Smethwick",
  "u-oliver": "Support",
};

async function branchFor(entry: SearchLogEntry) {
  if (entry.branch) return entry.branch;
  return (await getUserById(entry.userId))?.branch ?? SEED_BRANCHES[entry.userId] ?? "—";
}

async function suggestionLabel(query: string) {
  const suggestion = await suggestionKind(query);
  const term = suggestion.term ? suggestion.term.charAt(0).toUpperCase() + suggestion.term.slice(1) : "";
  if (suggestion.kind === "synonym") return { tone: suggestion.kind, suggestion: `Synonym: ${term}` };
  if (suggestion.kind === "spelling") return { tone: suggestion.kind, suggestion: `Spelling: ${term}` };
  if (suggestion.kind === "category") return { tone: suggestion.kind, suggestion: "Missing category" };
  return { tone: suggestion.kind, suggestion: "Missing product" };
}

export async function searchLogRows(logs: SearchLogEntry[]): Promise<SearchLogRow[]> {
  const groups = new Map<string, SearchLogEntry[]>();
  for (const entry of logs) {
    const key = entry.query.trim().toLowerCase();
    const list = groups.get(key) ?? [];
    list.push(entry);
    groups.set(key, list);
  }
  const rows = await Promise.all(
    [...groups.values()].map(async (entries) => {
      const ordered = [...entries].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      const latest = ordered[0];
      const label = await suggestionLabel(latest.query);
      return {
        query: latest.query.trim(),
        times: ordered.length,
        lastSearched: latest.createdAt,
        branch: await branchFor(latest),
        suggestion: label.suggestion,
        tone: label.tone,
        searches: await Promise.all(
          ordered.map(async (entry) => ({
            userName: entry.userName,
            createdAt: entry.createdAt,
            branch: await branchFor(entry),
          })),
        ),
      };
    }),
  );
  return rows.sort((a, b) => b.times - a.times || b.lastSearched.localeCompare(a.lastSearched));
}

export async function searchLogStats(logs: SearchLogEntry[]) {
  const now = Date.now();
  const week = 7 * 24 * 60 * 60 * 1000;
  const recent = logs.filter((entry) => now - Date.parse(entry.createdAt) <= week);
  const previous = logs.filter((entry) => {
    const age = now - Date.parse(entry.createdAt);
    return age > week && age <= week * 2;
  });
  const rows = await searchLogRows(logs);
  const branches = new Set((await Promise.all(logs.map(branchFor))).filter((branch) => branch !== "—"));
  const spelling = rows.filter((row) => row.tone === "synonym" || row.tone === "spelling").length;
  const missing = rows.filter((row) => row.tone === "missing" || row.tone === "category").length;
  let change = "No searches in the previous week";
  if (previous.length > 0) {
    const delta = Math.round(((recent.length - previous.length) / previous.length) * 100);
    change = delta === 0 ? "Same as last week" : delta < 0 ? `Down ${Math.abs(delta)}% on last week` : `Up ${delta}% on last week`;
  } else if (recent.length === 0) {
    change = "None in the last 7 days";
  }
  const top = (await searchLogRows(recent))[0];
  return {
    recent: recent.length,
    change,
    unique: rows.length,
    branches: branches.size,
    spelling,
    missing,
    insight: top
      ? `${top.times} ${top.times === 1 ? "search" : "searches"} for “${top.query}” this week. ${top.suggestion === "Missing product" || top.suggestion === "Missing category" ? "No matching product exists." : `Closest catalogue term: ${top.suggestion.replace(/^(Synonym|Spelling): /, "")}.`} Consider adding it to the catalogue.`
      : "No empty searches in the last 7 days.",
  };
}
