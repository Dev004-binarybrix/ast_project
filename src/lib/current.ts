import { cookies } from "next/headers";
import { openSession } from "./session-token";
import { BRANCHES } from "./types";
import { getUserById, readyUsers } from "./users";

export async function getCurrentUser() {
  await readyUsers();
  const jar = await cookies();
  const session = openSession(jar.get("ast_session")?.value);
  if (!session) return null;
  const user = getUserById(session.uid);
  if (!user || !user.enabled) return null;
  return user;
}

export async function getWorkingBranch(accountBranch: string) {
  const jar = await cookies();
  const chosen = jar.get("ast_branch")?.value;
  if (chosen && (BRANCHES as readonly string[]).includes(chosen)) return chosen;
  if ((BRANCHES as readonly string[]).includes(accountBranch)) return accountBranch;
  return "Highgate";
}

export async function recentSearches() {
  const jar = await cookies();
  try {
    const parsed = JSON.parse(jar.get("ast_recent")?.value ?? "[]") as unknown;
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string").slice(0, 6) : [];
  } catch {
    return [];
  }
}
