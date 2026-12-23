import { cookies } from "next/headers";
import { openSession } from "./session-token";
import { listRecentSearches } from "./search-history";
import { BRANCHES } from "./types";
import { getUserById, readyUsers } from "./users";

export async function getCurrentUser() {
  const jar = await cookies();
  await readyUsers();
  const session = openSession(jar.get("ast_session")?.value);
  if (!session) return null;
  const user = await getUserById(session.uid);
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
  const user = await getCurrentUser();
  if (!user) return [];
  return listRecentSearches(user.id);
}
